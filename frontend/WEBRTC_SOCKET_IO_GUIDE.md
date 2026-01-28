# WebRTC Socket.IO 연동 가이드

## 📋 개요

이 문서는 Socket.IO 기반 시그널링 서버와 WebRTC P2P 통신 구현에 대한 가이드입니다.

## 🏗️ 아키텍처

```
┌─────────────┐     Socket.IO      ┌─────────────┐
│  Client A   │ ◄─────────────────► │   Signaling │
│             │    (포트: 8092)     │   Server    │
└─────────────┘                     │ netty-socketio│
      ▲                             └─────────────┘
      │                                    ▲
      │         WebRTC P2P                 │
      │      (Direct Connection)           │
      ▼                                    ▼
┌─────────────┐                     ┌─────────────┐
│  Client B   │ ◄───────────────────► │  Client C   │
└─────────────┘                     └─────────────┘
```

## 🚀 빠른 시작

### 1. 환경 변수 설정

`.env.development` 파일:

```env
# Mock 사용 여부 (개발 시 true, 실서버 연동 시 false)
VITE_USE_MOCK_SIGNALING=false

# Socket.IO 시그널링 서버 URL
VITE_SIGNALING_URL=http://localhost:8092/ws-signaling

# API 서버 URL
VITE_API_BASE_URL=http://localhost:8080
```

### 2. 패키지 설치

```bash
npm install socket.io-client
```

### 3. 테스트 페이지 접속

```
http://localhost:5173/webrtc-test
```

## 📡 Socket.IO 이벤트 명세

### 연결 관련

| 이벤트       | Direction       | 설명                |
| ------------ | --------------- | ------------------- |
| `connect`    | Server → Client | Socket.IO 연결 성공 |
| `disconnect` | Server → Client | 연결 종료           |

### 방 관리

#### `join` (Client → Server)

방에 입장합니다.

**Payload:**

```typescript
{
  roomCode: string; // 6자리 방 코드
  userId: string; // UUID 형식 (하이픈 포함)
  nickname: string; // 사용자 닉네임
}
```

**Example:**

```typescript
socket.emit("join", {
  roomCode: "615308",
  userId: "1c4301d1-2e2d-4641-b042-987ddb8cdbed",
  nickname: "홍길동",
});
```

#### `user-joined` (Server → Client)

새 유저가 방에 입장했을 때 **모든 참가자**에게 브로드캐스트됩니다.

**Payload:**

```typescript
{
  roomCode: string;
  userId: string;
  nickname: string;
}
```

**Example:**

```typescript
socket.on("user-joined", (data) => {
  if (data.userId !== myUserId) {
    // 새 유저에게 Offer 전송
    createOfferAndSend(data.userId);
  }
});
```

### WebRTC 시그널링

#### `offer` (Client → Server → Client)

WebRTC SDP Offer를 **1:1**로 전달합니다.

**Payload:**

```typescript
{
  roomCode: string;
  senderId: string; // 발신자 UUID
  targetId: string; // 수신자 UUID
  payload: RTCSessionDescription; // SDP Offer
}
```

**Example:**

```typescript
// 송신
socket.emit("offer", {
  roomCode: "615308",
  senderId: myUserId,
  targetId: remoteUserId,
  payload: offer,
});

// 수신
socket.on("offer", async (data) => {
  if (data.targetId === myUserId) {
    await peerConnection.setRemoteDescription(data.payload);
    const answer = await peerConnection.createAnswer();
    socket.emit("answer", {
      roomCode: data.roomCode,
      senderId: myUserId,
      targetId: data.senderId,
      payload: answer,
    });
  }
});
```

#### `answer` (Client → Server → Client)

WebRTC SDP Answer를 **1:1**로 전달합니다.

**Payload:**

```typescript
{
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: RTCSessionDescription; // SDP Answer
}
```

#### `ice-candidate` (Client → Server → Client)

ICE Candidate를 **1:1**로 전달합니다.

**Payload:**

```typescript
{
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: {
    candidate: string;
    sdpMLineIndex: number;
    sdpMid: string;
  }
}
```

### 위치/상태 관리

#### `move` / `move-updated`

사용자 위치 이동 시 사용합니다.

**Client → Server:**

```typescript
socket.emit("move", {
  roomCode: "615308",
  userId: myUserId,
  x: 320.5,
  y: 180.0,
});
```

**Server → Client (브로드캐스트):**

```typescript
socket.on("move-updated", (data) => {
  // data: { roomCode, userId, x, y }
  updatePeerPosition(data.userId, data.x, data.y);
});
```

#### `ready` / `ready-updated`

준비 상태 변경 시 사용합니다.

**Client → Server:**

```typescript
socket.emit("ready", {
  roomCode: "615308",
  userId: myUserId,
  ready: true,
});
```

**Server → Client (브로드캐스트):**

```typescript
socket.on("ready-updated", (data) => {
  // data: { roomCode, userId, ready }
  updatePeerReady(data.userId, data.ready);
});
```

#### `z-index` / `z-index-updated`

레이어 순서 변경 시 사용합니다.

**Client → Server:**

```typescript
socket.emit("z-index", {
  roomCode: "615308",
  userId: myUserId,
  layers: [
    { userId: "uuid-1", type: "user", nickname: "홍길동", zIndex: 0 },
    { userId: "uuid-2", type: "user", nickname: "김철수", zIndex: 1 },
  ],
});
```

## 📝 사용 예제

### 1. 방 생성 및 입장

```typescript
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { createRoom } from "@/api/roomService";

// 1. 방 생성
const roomCode = await createRoom(4); // totalCuts: 4

// 2. 미디어 스트림 시작
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true,
});

// 3. 방 입장
const { joinRoom } = useWebRTCStore();
await joinRoom(roomCode, userId, nickname);
```

### 2. WebRTC 연결 흐름

#### 시나리오: A와 B가 연결

```
1. A가 방 입장
   - A → Server: join
   - Server → A: user-joined (A)

2. B가 방 입장
   - B → Server: join
   - Server → A, B: user-joined (B)

3. A가 B에게 Offer 전송
   - A → Server: offer (target: B)
   - Server → B: offer

4. B가 A에게 Answer 전송
   - B → Server: answer (target: A)
   - Server → A: answer

5. ICE Candidate 교환
   - A ↔ Server ↔ B: ice-candidate

6. P2P 연결 완료
   - A ══════ B (직접 연결)
```

### 3. Zustand Store 사용

```typescript
const {
  // 상태
  myUserId,
  myNickname,
  roomCode,
  peers,
  isConnected,

  // 액션
  joinRoom,
  leaveRoom,
  sendMove,
  sendReady,
  updateLayers,
} = useWebRTCStore();

// 위치 이동
sendMove(100, 200);

// 준비 상태 변경
sendReady(true);

// 레이어 순서 변경
updateLayers([
  { userId: "uuid-1", type: "user", nickname: "홍길동", zIndex: 0 },
  { userId: "uuid-2", type: "user", nickname: "김철수", zIndex: 1 },
]);
```

## 🧪 테스트 방법

### 로컬 테스트 (2개 브라우저)

1. 브라우저 A에서 `http://localhost:5173/webrtc-test` 접속
2. "스트림 시작" → "방 생성" → "방 입장"
3. 생성된 방 코드를 복사 (예: `ABC123`)
4. **다른 브라우저/시크릿 모드**로 같은 URL 접속
5. 같은 방 코드 입력 후 "방 입장"
6. 자동으로 P2P 연결되어 서로의 비디오가 보임

### Mock 환경 테스트

개발 중 백엔드 서버 없이 테스트하려면:

```env
VITE_USE_MOCK_SIGNALING=true
```

- Mock 환경에서는 가상 Peer가 2초, 5초 후 자동으로 참가합니다
- 실제 WebRTC 연결은 일어나지 않고 콘솔 로그만 출력됩니다

## 🔧 트러블슈팅

### 연결이 안 될 때

1. **환경 변수 확인**

   ```env
   VITE_USE_MOCK_SIGNALING=false  # 실서버 연동 시
   VITE_SIGNALING_URL=http://localhost:8092/ws-signaling
   ```

2. **Socket.IO 서버 실행 확인**

   ```bash
   # 포트 8092 리스닝 확인
   netstat -an | findstr 8092
   ```

3. **브라우저 콘솔 확인**
   - `🔌 [Socket.IO] 연결 성공` 메시지 확인
   - `✅ [Socket.IO] user-joined` 메시지 확인

### UUID 형식 오류

UUID는 **하이픈 포함** 표준 형식이어야 합니다:

```typescript
// ✅ 올바른 형식
"1c4301d1-2e2d-4641-b042-987ddb8cdbed";

// ❌ 잘못된 형식
"1c4301d12e2d4641b042987ddb8cdbed";
```

### ICE Candidate 실패

현재 STUN 서버 설정이 없으므로 **같은 네트워크**에서만 연결됩니다.

외부 네트워크 연결이 필요하면:

```typescript
const config: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};
```

## 📚 참고 자료

- [WebRTC API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [netty-socketio GitHub](https://github.com/mrniko/netty-socketio)

## 🎯 다음 단계

- [ ] STUN/TURN 서버 설정
- [ ] 화면 공유 기능
- [ ] 녹화 기능
- [ ] 네트워크 품질 모니터링
- [ ] 에러 핸들링 강화
