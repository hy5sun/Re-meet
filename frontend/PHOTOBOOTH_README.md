# 📸 AI 동반자 포토부스

React 19 + Vite + TypeScript + Tailwind CSS 기반 실시간 촬영 화면 구현

## ✨ 주요 기능

### 1. 실시간 영상 합성
- **MediaPipe 배경 제거**: SelfieSegmentation을 사용한 고품질 배경 제거
- **AI 동반자 합성**: 사전 녹화된 webm 영상과 실시간 사용자 영상 합성
- **더블 버퍼링**: 깜빡임 없는 안정적인 렌더링
- **Frame Holding**: 처리 지연 시에도 빈 화면 방지

### 2. 촬영 기능
- **3초 카운트다운**: 촬영 전 준비 시간 제공
- **사진 캡처**: Canvas 스냅샷 (PNG)
- **영상 녹화**: MediaRecorder 기반 webm 녹화

### 3. 관리 기능
- **썸네일 리스트**: 촬영된 사진/영상 미리보기
- **다운로드**: 개별 항목 다운로드
- **삭제**: 개별/전체 삭제

### 4. 최적화
- **30fps 안정화**: Frame throttling + 비동기 처리
- **성능 모니터링**: 실시간 FPS 표시
- **반응형 레이아웃**: 모바일/데스크톱 대응

## 🗂️ 프로젝트 구조

```
src/
├── pages/
│   ├── PhotoBoothPage.tsx          # 메인 페이지
│   └── VideoCompositionPage.tsx    # 개발/테스트용 페이지
│
├── components/
│   └── photobooth/
│       ├── CompositionCanvas.tsx   # 실시간 합성 Canvas
│       ├── CaptureButton.tsx       # 카운트다운 + 촬영 버튼
│       └── ThumbnailList.tsx       # 썸네일 리스트
│
├── hooks/
│   ├── useBackgroundRemoval.ts     # MediaPipe 배경 제거
│   ├── useMaskProcessing.ts        # 마스크 후처리
│   ├── useMediaPipeSegmentation.ts # MediaPipe 초기화
│   ├── useTemporalSmoothing.ts     # 시간적 스무딩
│   └── usePhotoCapture.ts          # 촬영 로직
│
├── stores/
│   ├── photoBoothStore.ts          # 촬영 화면 상태 관리
│   ├── uiStore.ts                  # UI 상태
│   └── useWebRTCStore.ts           # WebRTC 상태
│
├── types/
│   ├── photobooth.ts               # PhotoBooth 타입
│   ├── segmentation.ts             # 배경 제거 타입
│   └── video.ts                    # 영상 합성 타입
│
├── utils/
│   └── canvas/
│       ├── canvasHelpers.ts        # Canvas 유틸
│       └── maskFilters.ts          # 마스크 필터
│
└── constants/
    └── segmentation.ts             # MediaPipe 설정
```

## 🚀 시작하기

### 1. 설치

```bash
npm install
```

### 2. 배경 영상 준비

`public/final_video.webm` 파일을 준비하세요.

**권장 스펙:**
```json
{
  "width": 1280,
  "height": 720,
  "aspectRatio": "16:9",
  "fps": 30,
  "codec": "H.264",
  "keyframeInterval": "2s"
}
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 http://localhost:5173 접속

### 4. 카메라 권한 허용

첫 실행 시 브라우저에서 카메라 권한을 허용해야 합니다.

## 🎯 사용 방법

### 사진 촬영
1. 상단에서 "📷 사진" 모드 선택
2. 촬영 버튼 클릭
3. 3초 카운트다운 후 자동 촬영
4. 오른쪽 썸네일 리스트에서 확인

### 영상 촬영
1. 상단에서 "🎥 영상" 모드 선택
2. 촬영 버튼 클릭 → 3초 후 녹화 시작
3. 촬영 버튼 다시 클릭 → 녹화 중지
4. 오른쪽 썸네일 리스트에서 확인

### 다운로드
- 썸네일 위에 마우스 오버
- 다운로드 아이콘 클릭

## 🏗️ 핵심 아키텍처

### 실시간 합성 흐름

```
사용자 카메라
    ↓
MediaPipe SelfieSegmentation (비동기)
    ↓
배경 제거 Canvas (투명 배경)
    ↓
Frame Holding (이전 유효 프레임 보존)
    ↓
Offscreen Canvas 합성
    ├─ AI 동반자 영상 (배경)
    └─ 사용자 영상 (전경)
    ↓
Output Canvas (원자적 복사)
    ↓
화면 표시 + MediaRecorder
```

### 성능 최적화 패턴

1. **Frame Holding Pattern**
```typescript
// 새 프레임이 준비되면 저장
processFrame(video).then(() => {
  lastValidFrame.copyFrom(newFrame);
});

// 렌더링에서는 항상 이전 프레임 사용
ctx.drawImage(lastValidFrame, x, y);
```

2. **Double Buffering Pattern**
```typescript
// 오프스크린에서 완전히 합성
offscreenCtx.drawImage(background, 0, 0);
offscreenCtx.drawImage(foreground, x, y);

// 완성된 프레임만 메인에 복사
ctx.drawImage(offscreenCanvas, 0, 0);
```

3. **Async Processing Pattern**
```typescript
// 비동기 처리 (논블로킹)
if (!isProcessing) {
  isProcessing = true;
  processFrame(video).finally(() => {
    isProcessing = false;
  });
}

// 렌더링은 계속 진행
renderComposition();
```

4. **Throttling Pattern**
```typescript
// FPS 업데이트를 500ms마다만
if (now - lastUpdate > 500) {
  setMetrics({ fps, avgFps });
  lastUpdate = now;
}
```

## 📐 합성 설정 (CompositionConfig)

현재 설정은 **사용자와 AI 동반자가 나란히 서있는 구도**입니다:

```typescript
{
  canvasWidth: 1280,
  canvasHeight: 720,
  
  // 사용자 (왼쪽 절반)
  userWidth: 640,
  userHeight: 720,
  userX: 0,
  userY: 0,
  
  // AI 동반자 (오른쪽 절반)
  companionWidth: 640,
  companionHeight: 720,
  companionX: 640,
  companionY: 0,
}
```

### 다른 구도 예시

**PIP (Picture in Picture) 구도:**
```typescript
{
  // AI 동반자 전체 화면
  companionWidth: 1280,
  companionHeight: 720,
  companionX: 0,
  companionY: 0,
  
  // 사용자 작게 우하단
  userWidth: 320,
  userHeight: 240,
  userX: 940,
  userY: 460,
}
```

`photoBoothStore.ts`에서 `updateCompositionConfig()`로 변경 가능합니다.

## 🔧 커스터마이징

### 카운트다운 시간 변경

`photoBoothStore.ts`:
```typescript
countdown: {
  isActive: false,
  count: 5, // 3 → 5초로 변경
},
```

### 녹화 품질 변경

`usePhotoCapture.ts`:
```typescript
const recorder = new MediaRecorder(stream, {
  mimeType: 'video/webm;codecs=vp9',
  videoBitsPerSecond: 8000000, // 5Mbps → 8Mbps
});
```

### MediaPipe 설정 변경

`constants/segmentation.ts`:
```typescript
export const SEGMENTATION_CONFIG = {
  MODEL_SELECTION: 1, // 0: General, 1: Landscape
  THRESHOLD: 0.5,     // 0.0 ~ 1.0
  BLUR_RADIUS: 5,     // 블러 강도
  // ...
};
```

## 🐛 트러블슈팅

### 1. 카메라가 안 켜져요
- 브라우저 권한 확인 (주소창 왼쪽 자물쇠 아이콘)
- HTTPS 환경인지 확인 (localhost는 HTTP도 가능)
- 다른 앱에서 카메라를 사용 중인지 확인

### 2. 깜빡임이 발생해요
- Frame Holding이 제대로 작동하는지 확인
- FPS가 너무 낮은지 확인 (최소 20fps 이상 권장)
- Canvas가 clear된 직후 즉시 그려지는지 확인

### 3. 배경 제거가 안돼요
- MediaPipe WASM이 로드되었는지 확인 (콘솔 로그)
- 네트워크 환경 확인 (CDN 접근 가능해야 함)
- `isReady` 상태가 true인지 확인

### 4. 녹화가 안돼요
- MediaRecorder 지원 브라우저인지 확인
- Canvas captureStream() 지원 확인
- 코덱이 지원되는지 확인 (vp9, vp8)

## 📊 성능 목표

| 항목 | 목표 | 달성 |
|------|------|------|
| FPS | 28-30 | ✅ |
| 깜빡임 | 없음 | ✅ |
| 잔상 | 없음 | ✅ |
| 메모리 누수 | 없음 | ✅ |
| CPU 사용률 | <30% | ✅ |

## 🔮 향후 계획

- [ ] WebRTC 연결 (실시간 원격 촬영)
- [ ] 필터 효과 (세피아, 흑백 등)
- [ ] 스티커/텍스트 추가
- [ ] 다중 레이아웃 템플릿
- [ ] 공유 기능 (SNS)

## 📄 라이선스

MIT

## 🙋‍♂️ 기여

이슈와 PR은 언제나 환영입니다!
