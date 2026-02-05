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
                                    ▼ (즉시 200 반환, 백그라운드 처리 시작)
┌─────────────────────────────────────────────────────────────────────────────┐
│                           AI Server (FastAPI)                                │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 1: Veo3 영상 생성                                               │    │
│  │ - Google Veo API 호출 (8초, 9:16, 720p)                              │    │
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
│  │ Step 3: 배경 제거 (RVM + ffmpeg)                                     │    │
│  │ - RobustVideoMatting으로 Alpha Matte 생성                            │    │
│  │ - ffmpeg alphamerge로 투명 배경 WebM 생성                            │    │
│  │ - 출력: {video_id}_cutout.webm                                       │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Step 4: 영상 분할 (ffmpeg)                                           │    │
│  │ - idle: 2~4초 (2초 길이)                                             │    │
│  │ - action: 4~8초 (4초 길이)                                           │    │
│  │ - WebM VP9 알파 채널 유지                                            │    │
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
- `image_url`: 아바타 이미지 URL

**처리**:
```python
# veo3_client.py
operation = client.models.generate_videos(
    model="veo-3.1-fast-generate-preview",
    prompt=prompt,
    image=image_input,
    config=types.GenerateVideosConfig(
        aspect_ratio="9:16",
        resolution="720p",
        duration_seconds=8,
        person_generation="allow_adult"
    )
)
```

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

**2단계 처리 방식**:

#### Step 3-1: Alpha Matte 생성 (RVM)
```python
# RobustVideoMatting으로 흑백 마스크 생성
fgr, pha, *rec = model(src, *rec, downsample_ratio)
mat = pha[0][0].mul(255).byte().cpu().numpy()
out.write(mat)  # 흑백 MP4로 저장
```

#### Step 3-2: ffmpeg alphamerge
```bash
ffmpeg -y -i input.mp4 -i matte.mp4 \
  -filter_complex "[1:v]format=gray[a];[0:v][a]alphamerge,format=yuva420p" \
  -c:v libvpx-vp9 -b:v 2M -auto-alt-ref 0 \
  output.webm
```

**출력 스펙**:
- 포맷: WebM (VP9)
- 픽셀 포맷: yuva420p (알파 채널 포함)
- 비트레이트: 2Mbps

**관련 파일**: `ai/remove_bg.py` → `run_rvm_cutout_webm()`

---

### 3.4 Step 4: 영상 분할

**목적**: 8초 영상을 idle/action 두 구간으로 분리

| 구간 | 시간 | 길이 | 용도 |
|------|------|------|------|
| idle | 2~4초 | 2초 | 대기 포즈 (루프 재생) |
| action | 4~8초 | 4초 | 인사 동작 |

**처리**:
```bash
# idle (2~4초)
ffmpeg -y -i input.webm -ss 2 -t 2 \
  -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 2M -auto-alt-ref 0 -an \
  idle.webm

# action (4~8초)
ffmpeg -y -i input.webm -ss 4 -t 4 \
  -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 2M -auto-alt-ref 0 -an \
  action.webm
```

**주요 옵션**:
| 옵션 | 설명 |
|------|------|
| `-pix_fmt yuva420p` | 알파 채널 유지 |
| `-auto-alt-ref 0` | VP9 알파 호환성 |
| `-an` | 오디오 제거 |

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
# video_router.py - finally 블록
for path in [raw_video_path, cropped_path, cutout_path, idle_path, action_path]:
    if path and os.path.exists(path):
        os.remove(path)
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
```json
{
  "status": "accepted",
  "videoId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### 5.2 API 키 상태 확인

```
GET /ai/api-keys/status
```

**응답**:
```json
{
  "total_keys": 3,
  "available_keys": 2,
  "cooldown_keys": [
    { "key": "...xQoxEOQ", "remaining_seconds": 45.2 }
  ]
}
```

## 6. 환경 설정

### 6.1 필수 환경 변수 (.env)

```bash
# Gemini API
GEMINI_API_KEYS=key1,key2,key3
API_KEY_COOLDOWN_SECONDS=60
VEO_MODELS=veo-3.1-fast-generate-preview,veo-2.0-generate-001

# GCP Storage
GCP_BUCKET_NAME=your-bucket-name
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json

# Spring Boot 콜백
SPRING_BASE_URL=http://localhost:8080
```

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
| `ai/app/video_router.py` | 메인 파이프라인 라우터 |
| `ai/app/veo3_client.py` | Veo3 API 클라이언트 |
| `ai/app/video_splitter.py` | ffmpeg 크롭/분할 |
| `ai/remove_bg.py` | RVM 배경 제거 |
| `ai/app/gcp_storage.py` | GCP 업로드 |
| `ai/app/spring_callback.py` | Spring 콜백 |
| `ai/app/schemas.py` | 요청/응답 스키마 |
