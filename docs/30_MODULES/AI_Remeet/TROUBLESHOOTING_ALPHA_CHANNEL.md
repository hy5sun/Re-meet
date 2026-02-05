# WebM 알파 채널 손실 문제 해결

## 문제 현상

- 배경 제거(RVM) 후 생성된 `cutout.webm`은 알파 채널이 정상적으로 적용됨
- 그러나 GCP에 업로드된 최종 영상(`idle.webm`, `action.webm`)에서는 배경이 그대로 보임

## 원인

`split_video_webm()` 함수에서 영상을 자를 때 **재인코딩**하면서 알파 채널이 손실됨.

### 문제 코드

```python
# video_splitter.py - 기존 코드
subprocess.run([
    "ffmpeg", "-y",
    "-i", input_path,
    "-ss", "2",
    "-t", "2",
    "-c:v", "libvpx-vp9",  # 재인코딩 → 알파 채널 손실
    "-pix_fmt", "yuva420p",
    "-b:v", "2M",
    "-auto-alt-ref", "0",
    "-an",
    output_path
])
```

## 해결 방법

`-c:v copy`를 사용하여 **재인코딩 없이 스트림 복사**하면 알파 채널이 유지됨.

### 수정된 코드

```python
# video_splitter.py - 수정 코드
subprocess.run([
    "ffmpeg", "-y",
    "-ss", "2",        # -i 앞으로 이동 (input seeking, 더 빠름)
    "-i", input_path,
    "-t", "2",
    "-c:v", "copy",    # 재인코딩 없이 스트림 복사 → 알파 채널 유지
    "-an",
    output_path
])
```

### 주요 변경사항

| 항목 | 기존 | 수정 |
|------|------|------|
| 코덱 | `-c:v libvpx-vp9` (재인코딩) | `-c:v copy` (스트림 복사) |
| seek 위치 | `-i` 뒤 (output seeking) | `-i` 앞 (input seeking) |
| 추가 옵션 | `-pix_fmt`, `-b:v`, `-auto-alt-ref` | 불필요 (복사 시 원본 유지) |

## 디버깅 과정

### 1단계: 문제 범위 좁히기

| 확인 항목 | 결과 |
|----------|------|
| crop 문제? | X - crop된 영상으로 원본 코드 테스트 시 정상 |
| matte 생성 문제? | X - matte 파일 확인 시 정상 |
| ffmpeg alphamerge 문제? | X - 수동 ffmpeg 실행 시 정상 |
| cutout.webm 문제? | X - 배경 제거 정상 |
| split 후 문제? | **O** - idle.webm, action.webm에서 알파 채널 손실 |

### 2단계: 파이프라인 단계별 확인

```
Step 1: Veo3 영상 생성 → OK
Step 2: 3:4 크롭 → OK
Step 3: 배경 제거 (RVM + ffmpeg alphamerge) → OK ✅
Step 4: 영상 split → FAIL ❌ (알파 채널 손실)
Step 5: GCP 업로드 → (Step 4 문제로 인해 투명 없는 영상 업로드)
```

### 3단계: 원인 분석

ffmpeg에서 `-c:v libvpx-vp9`로 재인코딩할 때, 알파 채널이 제대로 처리되지 않음.
`-c:v copy`로 스트림을 그대로 복사하면 알파 채널이 유지됨.

## 참고: WebM 알파 채널 확인 방법

Windows 기본 동영상 플레이어는 알파 채널을 지원하지 않아 배경이 검은색으로 보임.
**Chrome 브라우저**에서 열어야 투명 배경이 제대로 표시됨.

```bash
# Chrome에서 확인
1. Chrome 브라우저 열기
2. Ctrl+O
3. webm 파일 선택
# 배경이 흰색/체크무늬로 보이면 투명 적용된 것
```

## 관련 파일

- `ai/app/video_splitter.py` - split_video_webm() 함수
- `ai/remove_bg.py` - run_rvm_cutout_webm() 함수
