# 시그널링 서비스

WebRTC 시그널링을 위한 추상화 계층입니다.

## 📁 구조

```
signaling/
├── types.ts                      # 타입 정의
├── MockSignalingService.ts       # Mock 구현 (개발용)
├── WebSocketSignalingService.ts  # WebSocket 구현 (운영용)
├── SignalingFactory.ts           # 팩토리 패턴
└── index.ts                      # 진입점
```

## 🚀 사용법

### 1. 시그널링 서비스 생성

```typescript
import { createSignalingService } from '@/services/signaling';

const signalingService = createSignalingService();
```

### 2. 방 참가

```typescript
await signalingService.connect('room-123', 'user-456');
```

### 3. 이벤트 리스너 등록

```typescript
// Peer 참가 감지
signalingService.onPeerJoin((peerId) => {
  console.log(`새 참가자: ${peerId}`);
});

// Peer 퇴장 감지
signalingService.onPeerLeave((peerId) => {
  console.log(`퇴장: ${peerId}`);
});

// 메시지 수신
signalingService.onMessage((message) => {
  if (message.type === 'offer') {
    // Offer 처리
  } else if (message.type === 'answer') {
    // Answer 처리
  } else if (message.type === 'ice-candidate') {
    // ICE Candidate 처리
  }
});
```

### 4. 메시지 전송

```typescript
// Offer 전송
signalingService.sendOffer('target-peer-id', offer);

// Answer 전송
signalingService.sendAnswer('target-peer-id', answer);

// ICE Candidate 전송
signalingService.sendIceCandidate('target-peer-id', candidate);
```

### 5. 연결 종료

```typescript
signalingService.disconnect();
```

## 🎭 Mock vs Real 전환

`.env.development` 파일에서 환경변수 변경:

```bash
# Mock 사용
VITE_USE_MOCK_SIGNALING=true

# 실제 WebSocket 사용
VITE_USE_MOCK_SIGNALING=false
```

## ✅ Mock 모드로 할 수 있는 것

- ✅ 시그널링 플로우 개발
- ✅ UI/UX 구현 및 테스트
- ✅ 상태 관리 로직 검증
- ✅ 콘솔 로그로 메시지 흐름 확인
- ✅ 백엔드 대기 없이 프론트엔드 개발

## 🔜 백엔드 연동 시

1. `WebSocketSignalingService.ts`의 TODO 부분 구현
2. `.env.production`의 `VITE_SIGNALING_URL` 수정
3. 백엔드 메시지 포맷에 맞게 파싱/변환 로직 추가
4. 환경변수 `VITE_USE_MOCK_SIGNALING=false`로 변경

## 📝 백엔드에 요청할 정보

- WebSocket 엔드포인트 URL
- 메시지 포맷 (JSON 스키마)
- 인증 방식 (Token, Query Params 등)
- Offer/Answer/ICE Candidate 메시지 구조
- Join/Leave 이벤트 메시지 구조
- Peer 목록 조회 방법
