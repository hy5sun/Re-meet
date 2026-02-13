# 영상 생성 파이프라인 가이드

이 문서는 AI 서버의 **영상 생성 파이프라인** 전체 흐름을 설명합니다.

## 1. 개요

Spring Boot에서 영상 생성 요청을 받으면, AI 서버가 다음 단계를 순차적으로 실행합니다:

1. **Veo3 영상 생성** - Google Veo API로 8초 영상 생성
2. **3:4 크롭** - 9:16 비율을 3:4 비율로 변환
3. **배경 제거** - RobustVideoMatting으로 인물 누끼
4. **영상 분할** - idle(2~4초) / action(4~8초)로 분리
5. **GCP 업로드** - Cloud Storage에 업로드
6. **Spring 콜백** - 완료/실패 알림

## 2. 파이프라인 아키텍처

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Spring Boot                                        │
│  POST /ai/videos/generate                                                   │
│  { video_id, prompt, image_url }                                            │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼ (즉시 accepted 반환)
┌─────────────────────────────────────────────────────────────────────────────┐
│                       AI Server (FastAPI) - video_router.py                  │
│                                                                              │
│   RQ_ENABLED=true                       RQ_ENABLED=false (fallback)         │
│   ┌──────────────────────┐              ┌──────────────────────┐            │
│   │ Redis Queue enqueue  │              │ BackgroundTasks      │            │
│   │ job_id=video:{id}    │              │ process_video()      │            │
│   └──────────┬───────────┘              └──────────────────────┘            │
└──────────────┼──────────────────────────────────────────────────────────────┘
               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                     RQ Worker (video_jobs.py)                                │
│                     process_video_job() → process_video()                    │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 1: Veo3 영상 생성                                               │    │
│  │ - Google Veo API 호출 (8초, 9:16, 720p)                              │    │
│  │ - API 키 로테이션 + 모델 폴백                                         │    │
│  │ - 출력: {video_id}_raw.mp4                                           │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 2: 3:4 크롭 (ffmpeg)                                            │    │
│  │ - 9:16 → 3:4 중앙 크롭                                               │    │
│  │ - 720x960, 30fps로 스케일                                            │    │
│  │ - 출력: {video_id}_cropped.mp4                                       │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 3: 배경 제거 (RVM Worker + ffmpeg)                              │    │
│  │ - 전용 워커 프로세스에서 RVM 실행 (job_id 매칭)                       │    │
│  │ - Alpha Matte → ffmpeg alphamerge → 투명 WebM                       │    │
│  │ - 출력: {video_id}_cutout.webm                                       │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 4: 영상 분할 (ffmpeg -c:v copy)                                 │    │
│  │ - idle: 2~4초 (2초 길이)                                             │    │
│  │ - action: 4~8초 (4초 길이)                                           │    │
│  │ - 스트림 복사로 알파 채널 유지                                         │    │
│  │ - 출력: {video_id}_idle.webm, {video_id}_action.webm                 │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 5: GCP 업로드                                                   │    │
│  │ - videos/{video_id}/idle.webm                                        │    │
│  │ - videos/{video_id}/action.webm                                      │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 6: Spring 콜백                                                  │    │
│  │ - 성공: POST /api/v1/videos/{video_id}/complete                      │    │
│  │ - 실패: POST /api/v1/videos/{video_id}/fail                          │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 3. 각 단계 상세

### 3.1 Step 1: Veo3 영상 생성

**입력**:
- `prompt`: 영상 생성 프롬프트
- `image_url`: 아바타 이미지 URL (httpx로 다운로드 → EXIF 보정 → 1024x1024 리사이즈 → JPEG 85% 압축)

**처리**:
```python
# veo3_client.py
config = types.GenerateVideosConfig(
    aspect_ratio="9:16",
    resolution="720p",
    duration_seconds=8,
    person_generation="allow_adult"
)

image_input = types.Image(
    image_bytes=img_bytes,
    mime_type="image/jpeg"
)

operation = client.models.generate_videos(
    model=model_name,  # VEO_MODEL_NAMES 환경 변수에서 순서대로 시도
    prompt=prompt,
    image=image_input,
    config=config
)

# 완료될 때까지 5초 간격 polling
while not operation.done:
    time.sleep(5)
    operation = client.operations.get(operation)
```

**URI 추출 (3중 안전장치)**:
1. 직접 `uri` 속성 접근
2. 정규식: `uri=['"]?(https://...)`
3. 정규식: `uri: "..."`

**출력**:
- `{video_id}_raw.mp4` (9:16, 720p, 8초)

**관련 파일**: `ai/app/veo3_client.py`

---

### 3.2 Step 2: 3:4 크롭

**목적**: 9:16 비율을 프론트엔드에서 사용할 3:4 비율로 변환

**처리**:
```bash
ffmpeg -y -i input.mp4 \
  -vf "crop=iw:ih*3/4:0:(ih-ih*3/4)/2,scale=720:960,setsar=1,fps=30" \
  -c:v libx264 -preset fast -crf 28 \
  output.mp4
```

**필터 설명**:
| 필터 | 설명 |
|------|------|
| `crop=iw:ih*3/4:0:(ih-ih*3/4)/2` | 세로 중앙에서 3:4 비율로 크롭 |
| `scale=720:960` | 720x960으로 스케일 |
| `setsar=1` | 픽셀 종횡비 1:1로 설정 |
| `fps=30` | 30fps로 고정 |

**출력 스펙**:
- 해상도: 720x960 (3:4)
- FPS: 30
- 코덱: H.264
- CRF: 28 (품질)

**관련 파일**: `ai/app/video_splitter.py` → `crop_video()`

---

### 3.3 Step 3: 배경 제거

**목적**: 인물만 남기고 배경을 투명하게 처리

**실행 방식**: 전용 워커 프로세스에서 실행 (`run_rvm_cutout_in_worker()`)
- multiprocessing 기반 워커 프로세스가 RVM 모델을 상시 로드
- job_id 기반 요청/응답 매칭으로 동시 요청 안전성 보장
- threading Lock으로 워커 접근 직렬화

**2단계 처리 방식**:

#### Step 3-1: Alpha Matte 생성 (RVM)
```python
# RobustVideoMatting (MobileNetV3, downsample_ratio=0.25)
# CUDA 자동 감지 (없으면 CPU fallback)
fgr, pha, *rec = model(src, *rec, downsample_ratio)
mat = pha[0][0].mul(255).byte().cpu().numpy()
out.write(mat)  # 흑백 MP4로 저장 (mp4v 코덱)
```

#### Step 3-2: ffmpeg alphamerge
```bash
ffmpeg -y -hide_banner -loglevel error \
  -i input.mp4 -i matte.mp4 \
  -filter_complex "[0:v][1:v]alphamerge" \
  -c:v libvpx-vp9 -pix_fmt yuva420p \
  -b:v 2M -auto-alt-ref 0 \
  output.webm
```

> **주의**: ffmpeg 합성 타임아웃은 300초로 설정. 임시 matte 파일은 합성 완료/실패 후 자동 삭제.

**출력 스펙**:
- 포맷: WebM (VP9)
- 픽셀 포맷: yuva420p (알파 채널 포함)
- 비트레이트: 2Mbps

**관련 파일**: `ai/remove_bg.py` → `run_rvm_cutout_webm()`, `run_rvm_cutout_in_worker()`

---

### 3.4 Step 4: 영상 분할

**목적**: 8초 영상을 idle/action 두 구간으로 분리

| 구간 | 시간 | 길이 | 용도 |
|------|------|------|------|
| idle | 2~4초 | 2초 | 대기 포즈 (루프 재생) |
| action | 4~8초 | 4초 | 인사 동작 |

**처리** (스트림 복사 방식 — 알파 채널 유지):
```bash
# idle (2~4초) — -ss를 -i 앞에 배치 (input seeking, 더 빠름)
ffmpeg -y -ss 2 -i input.webm -t 2 -c:v copy -an idle.webm

# action (4~8초)
ffmpeg -y -ss 4 -i input.webm -t 4 -c:v copy -an action.webm
```

**주요 옵션**:
| 옵션 | 설명 |
|------|------|
| `-c:v copy` | 재인코딩 없이 스트림 복사 (알파 채널 유지) |
| `-ss N` (`-i` 앞) | input seeking (output seeking보다 빠름) |
| `-an` | 오디오 제거 |

> **참고**: 이전에는 `-c:v libvpx-vp9`로 재인코딩하여 알파 채널이 손실되는 버그가 있었음. 자세한 내용은 [TROUBLESHOOTING_ALPHA_CHANNEL.md](./TROUBLESHOOTING_ALPHA_CHANNEL.md) 참조.

**관련 파일**: `ai/app/video_splitter.py` → `split_video_webm()`

---

### 3.5 Step 5: GCP 업로드

**저장 경로**:
```
gs://{BUCKET_NAME}/videos/{video_id}/idle.webm
gs://{BUCKET_NAME}/videos/{video_id}/action.webm
```

**처리**:
```python
# gcp_storage.py
client = storage.Client()
bucket = client.bucket(settings.GCP_BUCKET_NAME)
blob = bucket.blob(f"videos/{video_id}/{file_name}")
blob.upload_from_filename(file_path)
```

**반환값**: GCP path (예: `videos/550e8400-.../idle.webm`)

**관련 파일**: `ai/app/gcp_storage.py`

---

### 3.6 Step 6: Spring 콜백

#### 성공 시
```
POST /api/v1/videos/{video_id}/complete
{
  "idlePosePath": "videos/{video_id}/idle.webm",
  "actionPosePath": "videos/{video_id}/action.webm"
}
```

#### 실패 시
```
POST /api/v1/videos/{video_id}/fail
{
  "status": "FAILED",
  "error": "에러 메시지"
}
```

**관련 파일**: `ai/app/spring_callback.py`

## 4. 임시 파일 관리

파이프라인 완료/실패 후 모든 임시 파일을 자동 정리합니다:

| 파일 | 설명 |
|------|------|
| `{video_id}_raw.mp4` | Veo3 원본 영상 |
| `{video_id}_cropped.mp4` | 크롭된 영상 |
| `{video_id}_cutout.webm` | 배경 제거된 영상 |
| `{video_id}_idle.webm` | idle 구간 |
| `{video_id}_action.webm` | action 구간 |

```python
# video_pipeline.py - finally 블록
for path in [raw_video_path, cropped_path, cutout_path, idle_path, action_path]:
    if path and os.path.exists(path):
        try:
            os.remove(path)
            cleaned_files.append(path)
        except OSError as e:
            logger.error(f"[{video_id}] 임시 파일 삭제 실패 {path}: {e}")
```

## 5. API 명세

### 5.1 영상 생성 요청

```
POST /ai/videos/generate
Content-Type: application/json

{
  "video_id": "550e8400-e29b-41d4-a716-446655440000",
  "prompt": "A professional woman in a black suit...",
  "image_url": "https://storage.googleapis.com/.../avatar.jpg"
}
```

**응답** (즉시 반환):

RQ 활성화 시:
```json
{
  "status": "accepted",
  "videoId": "550e8400-e29b-41d4-a716-446655440000",
  "jobId": "video:550e8400-e29b-41d4-a716-446655440000"
}
```

RQ 비활성화 시 (BackgroundTasks fallback):
```json
{
  "status": "accepted",
  "videoId": "550e8400-e29b-41d4-a716-446655440000"
}
```

> **참고**: RQ enqueue 실패 시 자동으로 BackgroundTasks로 fallback.
> 동일 video_id에 대해 이미 RQ job이 존재하면 기존 job 정보를 반환.

### 5.2 RQ Job 상태 확인

```
GET /ai/videos/{video_id}/job-status
```

**응답**:
```json
{
  "job_id": "video:550e8400-...",
  "status": "started",
  "created_at": "2026-02-13T10:00:00",
  "started_at": "2026-02-13T10:00:01",
  "ended_at": null,
  "exc_info": null
}
```

> RQ 비활성화 시 400 에러 반환.

### 5.3 큐 통계 조회

```
GET /ai/queue/stats
```

**응답**:
```json
{
  "queue": "video_generation",
  "queued": 2,
  "started": 1,
  "finished": 5,
  "failed": 0,
  "deferred": 0,
  "workers": 1,
  "worker_names": ["worker-1"]
}
```

### 5.4 API 키 상태 확인

```
GET /ai/api-keys/status
```

**응답**:
```json
{
  "total_keys": 3,
  "available_keys": 2,
  "scopes": {
    "veo-3.1-fast-generate-preview": {
      "total_keys": 3,
      "available_keys": 2,
      "cooldown_keys": [
        { "key": "...xQoxEOQ", "remaining_seconds": 45.2 }
      ]
    }
  },
  "cooldown_keys": [
    {
      "key": "...xQoxEOQ",
      "scopes": [
        { "scope": "veo-3.1-fast-generate-preview", "remaining_seconds": 45.2 }
      ]
    }
  ]
}
```

## 6. 환경 설정

### 6.1 필수 환경 변수 (.env)

```bash
# Gemini API
GEMINI_API_KEYS=key1,key2,key3
API_KEY_COOLDOWN_SECONDS=60
VEO_MODEL_NAMES=veo-3.1-fast-generate-preview,veo-3.1-generate-preview

# GCP Storage
GCP_BUCKET_NAME=your-bucket-name
GCP_CREDENTIALS=<Base64로 인코딩된 서비스 계정 키 JSON>

# Spring Boot 콜백
SPRING_BASE_URL=http://localhost:8080

# RQ (Job Queue) - 선택
RQ_ENABLED=true
REDIS_URL=redis://localhost:6379/0
# 또는 개별 설정:
# REDIS_HOST=localhost
# REDIS_PORT=6379
# REDIS_DB=0
# REDIS_PASSWORD=
RQ_QUEUE_NAME=video_generation
RQ_JOB_TIMEOUT_SECONDS=3600
RQ_RETRY_MAX=3
RQ_RETRY_INTERVALS_SECONDS=60,300,600
```

> **참고**: `GCP_CREDENTIALS`는 서비스 계정 키 JSON을 Base64로 인코딩한 문자열. 서버 시작 시 자동으로 디코딩하여 임시 파일로 저장 후 `GOOGLE_APPLICATION_CREDENTIALS` 환경 변수에 설정.

### 6.2 시스템 요구사항

| 항목 | 요구사항 |
|------|----------|
| Python | 3.10+ |
| ffmpeg | 4.4+ (libvpx-vp9 지원) |
| PyTorch | CUDA 권장 (배경 제거 속도) |
| 메모리 | 8GB+ 권장 |

## 7. 로그 예시

```
[video-id] 영상 생성 요청 수신. 백그라운드 처리 시작.
[video-id] Step 1: Veo3 영상 생성 시작
[video-id] 시도 1/3, 모델: veo-3.1-fast-generate-preview, API 키: ...xQoxEOQ
[video-id] Step 1: Veo3 영상 생성 완료: /tmp/video-id_raw.mp4
[video-id] Step 2: 3:4 크롭 시작
[video-id] Step 2: 3:4 크롭 완료: /tmp/video-id_cropped.mp4
[video-id] Step 3: 배경 제거 시작 (WebM 투명)
[RVM] Step 1: Alpha matte 생성 중... frames=240, size=720x960, fps=30
[RVM] Step 1 완료: /tmp/matte_video-id_cropped.mp4
[RVM] Step 2: 투명 WebM 합성 중...
[RVM] Step 2 완료: /tmp/video-id_cutout.webm
[video-id] Step 3: 배경 제거 완료: /tmp/video-id_cutout.webm
[video-id] Step 4: 영상 자르기 시작
[video-id] Step 4: 영상 자르기 완료. Idle: /tmp/video-id_idle.webm, Action: /tmp/video-id_action.webm
[video-id] Step 5: GCP 업로드 시작
[video-id] Uploaded idle.webm to gs://bucket/videos/video-id/idle.webm
[video-id] Uploaded action.webm to gs://bucket/videos/video-id/action.webm
[video-id] Step 5: GCP 업로드 완료
[video-id] Step 6: Spring 완료 콜백 호출
[video-id] Spring 완료 콜백 성공
[video-id] 전체 파이프라인 성공적으로 완료.
[video-id] 임시 파일 정리 시작
[video-id] 다음 임시 파일 정리 완료: /tmp/video-id_raw.mp4, /tmp/video-id_cropped.mp4, ...
```

## 8. 에러 처리

| 에러 | 원인 | 대응 |
|------|------|------|
| `VeoQuotaExceededError` | 모든 API 키 한도 초과 | 키 추가 또는 대기 |
| `VeoContentFilterError` | 콘텐츠 필터링 | 프롬프트/이미지 수정 |
| `subprocess.CalledProcessError` | ffmpeg 실패 | 로그 확인, ffmpeg 설치 확인 |
| `RuntimeError: RVM Worker Error` | 배경 제거 실패 | 메모리/GPU 확인 |
| `GoogleCloudError` | GCP 업로드 실패 | 인증/권한 확인 |

## 9. 관련 파일

| 파일 | 설명 |
|------|------|
| `ai/app/video_pipeline.py` | 파이프라인 오케스트레이터 (6단계 순차 실행) |
| `ai/app/video_router.py` | FastAPI 엔드포인트 (생성/상태조회/큐통계) |
| `ai/app/veo3_client.py` | Veo3 API 클라이언트 (키 로테이션/모델 폴백) |
| `ai/app/video_splitter.py` | ffmpeg 크롭/분할 |
| `ai/remove_bg.py` | RVM 배경 제거 (워커 프로세스 관리 포함) |
| `ai/app/gcp_storage.py` | GCP Cloud Storage 업로드 |
| `ai/app/spring_callback.py` | Spring Boot 완료/실패 콜백 |
| `ai/app/api_key_manager.py` | API 키 Round-Robin 로테이션 |
| `ai/app/video_jobs.py` | RQ 워커 작업 함수 |
| `ai/app/rq_config.py` | Redis/RQ 설정 관리 |
| `ai/app/schemas.py` | Pydantic 요청/응답 스키마 |
| `ai/config.py` | 환경 변수 설정 및 초기화 |
| `ai/main.py` | FastAPI 앱 진입점 |
