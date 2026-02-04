# WebSocket Signaling
노션에도 정리 되어있습니다 (AI용)


# WebSocket API

도메인: room
사용자: user

## 시그널링 이전에 방장이 ROOM API로 방 생성후 roomCode 받고 통신할 것.

방생성 api는 현재 다른 코드들이 만들어진게 없어서 인자로 totalCuts정도만 넣고 나머지 안 넣어도 잘 생성될거임

방생성 → 코드받기 `Room: "ABC123"`

`┌──────────────┐
│   Socket.IO  │
│  Room Pool   │
│              │
│  "ABC123" ───┼──► Client A (sessionId: xxx)
│              │
│              ├──► Client B (sessionId: yyy)
│              │
│              └──► Client C (sessionId: zzz)
│              │
│  "XYZ789" ───┼──► Client D
│              │
└──────────────┘

C가 join하면 → A, B에게 "user-joined" 이벤트 전송 (C 본인은 ACK로 결과 수신)`

**Socket.IO가 자체적으로 room 개념을 제공**하고, 우리는 `roomCode`를 그 room의 이름으로 사용하고 있습니다. 그래서 같은 `roomCode`로 join한 사람들끼리만 이벤트가 전달됩니다.

**방 인원 제한: 최대 3명**

## **연결 정보**

| 항목 | 값 |
| --- | --- |
| 프로토콜 | Socket.IO (netty-socketio 2.0.11) |
| 포트 | 8092 (별도 서버, Spring Boot 포트와 분리) |
| 네임스페이스 | `/ws-signaling` |
| 전송 방식 | WebSocket, Polling (fallback) |
| **URL** | `http://{host}:8092/ws-signaling` |

### **연결 예시 (JavaScript)**

```jsx
import { io } from "socket.io-client"; //예제는 순수 JS로 구현됨  netty-socketio로 해도 잘 될거임

const socket = io("http://localhost:8092/ws-signaling", {
  transports: ["websocket", "polling"]
});

socket.on("connect", () => {
  console.log("Connected:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("Disconnected:", reason);
});

```

---

## **이벤트 목록**

| 이벤트 (Client -> Server) | 응답 이벤트 (Server -> Client) | 설명 |
| --- | --- | --- |
| `join` | ACK(JoinAckResponse) + `user-joined` | 방 입장 (본인=ACK, 다른 사람=이벤트) |
| `move` | `move-updated` | 참가자 위치 이동 |
| `resize` | `resize-updated` | 참가자 크기 변경 |
| `ready` | `ready-updated` | 준비 상태 변경 |
| `z-index` | `z-index-updated` | 레이어 순서 변경 |
| `offer` | `offer` (대상에게 전달) | WebRTC offer |
| `answer` | `answer` (대상에게 전달) | WebRTC answer |
| `ice-candidate` | `ice-candidate` (대상에게 전달) | ICE candidate |
| `send-to` | `eventType` 값으로 전달 (1:1) | 범용 이벤트 - 특정 유저에게 전달 |
| `send-all` | `eventType` 값으로 전달 (브로드캐스트) | 범용 이벤트 - 방 전체 (본인 포함) |
| `send-others` | `eventType` 값으로 전달 (브로드캐스트) | 범용 이벤트 - 방 전체 (본인 제외) |
| `kick` | ACK(boolean) + `user-kicked` | 방장이 참가자 강제퇴장 |
| (disconnect) | `user-disconnected` | 유저 연결 끊김 시 같은 방에 브로드캐스트 |
| (reconnect) | `user-reconnected` | 같은 userId로 재입장 시 같은 방에 브로드캐스트 |

---

# 주의 및 참고사항

- **UUID는 하이픈 포함 표준 형식임**
    - `1c4301d1-2e2d-4641-b042-987ddb8cdbed` (O)
    - `1c4301d12e2d4641b042987ddb8cdbed` (X)
- key 이름 잘못 적어도 해당 값 제외하고 보내지긴함
- value도 타입만 맞으면 잘보내짐
- 예시: offer 이벤트의 경우

```
//이런식
{
    "roomCode": "575592", //정상
    "senderId": "1c4301d1-2e2d-4641-b042-987ddb8cdbed", // 정상
    "targetId": "1c4301d1-2e2d-4641-b042-987ddb8cdbea", // 정상
    "payload": {"something": "val"},
    //위 내용은 전부 잘 보내짐
    "what" :"123" //무시됨
}
```

- webrtc연결과 websocket 연결은 별개. 서버 소켓과 연결되어있고 join해서 같은 방들어왔으면 다른 사람들과 통신가능.
- **STUN 서버 설정 없음 (필요한경우 구글꺼쓰거나 도커로 띄우거나. 후순위)**

---

## **이벤트 상세**

### **1. join**

방에 입장합니다. 서버는 방 존재/상태/인원 등을 검증한 뒤, 결과를 **ACK**로 반환합니다.
성공 시 같은 방의 **다른** 참가자에게 `user-joined` 이벤트가 브로드캐스트됩니다 (본인 제외).
같은 userId로 재입장하면 기존 소켓을 끊고 재연결 처리되며, `user-reconnected` 이벤트가 브로드캐스트됩니다.

**Direction**: Client → Server

**Payload**:

```tsx
interface JoinRoomRequest {
  roomCode: string;   // 방 코드 (6자리)
  userId: string;     // 사용자 고유 UUID
  nickname: string;   // 닉네임
}
```

**ACK 응답 (JoinAckResponse)**:

```tsx
interface JoinAckResponse {
  success: boolean;          // 성공 여부
  reason?: string;           // 실패 사유 코드 (실패 시)
  message: string;           // 상세 메시지
  participants?: Participant[];  // 현재 방 참가자 목록 (성공 시)
  currentStage?: string;     // 현재 방 진행 단계 (성공 시)
  layers?: LayerInfo[];      // 현재 레이어 순서 (성공 시)
}

interface Participant {
  userId: string;       // 사용자 UUID
  nickname: string;     // 닉네임
  isHost: boolean;      // 방장 여부
  ready: boolean;       // 준비 상태
  connected: boolean;   // 현재 연결 상태
  x?: number;           // X 좌표
  y?: number;           // Y 좌표
  width?: number;       // 너비 (기본값: 1.0)
  height?: number;      // 높이 (기본값: 1.0)
}

interface LayerInfo {
  userId: string;       // 사용자 UUID
  type: string;         // 레이어 타입 ("user", "bg", "ai")
  nickname: string;     // 닉네임
  zIndex: number;       // z-index (0 = 맨 위)
}
```

**currentStage 값**:

| stage | 설명 |
|-------|------|
| `waiting-room` | 대기실 (기본값) |
| `select-avatar` | 아바타 선택 |
| `select-bg` | 배경 선택 |
| `waiting-booth` | 부스 대기 |
| `booth` | 부스 촬영 |
| `decorate` | 꾸미기 |
| `result` | 결과 |

**ACK 실패 사유 코드**:

| reason | 설명 |
| --- | --- |
| `ROOM_NOT_FOUND` | 존재하지 않는 방 코드 |
| `ROOM_FULL` | 방 인원 가득 참 (최대 3명) |
| `INVALID_ROOM_STATUS` | 현재 입장할 수 없는 방 상태 (WAITING만 입장 가능) |
| `INTERNAL_ERROR` | 서버 내부 오류 |

**예시**:

```jsx
// 입장 요청
socket.emit("join", {
  "roomCode": "615308",
  "userId": "1c4301d1-2e2d-4641-b042-987ddb8cdbed",
  "nickname": "홍길동"
}, (ack) => {
  // ACK 콜백
  if (ack.success) {
    console.log("입장 성공!", ack.participants);
    // ack.participants = [{ userId, nickname, isHost, ready, connected, x, y, width, height }, ...]
    // ack.currentStage = "waiting-room" | "select-bg" | ...
    // ack.layers = [{ userId, type, nickname, zIndex }, ...]

    // 재연결 시 상태 복원
    if (ack.currentStage) {
      setCurrentStage(ack.currentStage);
    }
    if (ack.layers && ack.layers.length > 0) {
      ack.layers.forEach(layer => setLayerZIndex(layer.userId, layer.zIndex));
    }
  } else {
    console.log("입장 실패:", ack.reason, ack.message);
    // ack.reason = "ROOM_NOT_FOUND" | "ROOM_FULL" | "INVALID_ROOM_STATUS" | "INTERNAL_ERROR"
  }
});
```

---

### **2. user-joined**

새로운 유저가 방에 입장했을 때 같은 방의 **다른** 참가자에게 전송됩니다. (입장한 본인에게는 전송되지 않음 — 본인은 ACK로 결과 수신)

**Direction**: Server → Client (Broadcast, 본인 제외)

**Payload**:

```tsx
interface UserJoinedEvent {
  userId: string;     // 입장한 사용자 UUID
  nickname: string;   // 입장한 사용자 닉네임
}
```

**예시**:

```jsx
socket.on("user-joined", (data) => {
  console.log(`${data.nickname}(${data.userId})님이 입장했습니다.`);

  // 새 유저에게 Offer 생성 (기존 참가자가 수행)
  createOfferAndSend(data.userId);
});
```

---

### **2-1. user-disconnected**

유저의 소켓 연결이 끊겼을 때 같은 방의 다른 참가자에게 자동 전송됩니다. (서버가 disconnect 감지 시 자동 발생)

**Direction**: Server → Client (Broadcast)

**Payload**:

```tsx
interface UserDisconnectedEvent {
  userId: string;     // 연결 끊긴 사용자 UUID
  nickname: string;   // 닉네임
  reason: string;     // 사유 (현재 "CONNECTION_LOST" 고정)
}
```

**예시**:

```jsx
socket.on("user-disconnected", (data) => {
  console.log(`${data.nickname}(${data.userId})님의 연결이 끊겼습니다. (${data.reason})`);

  // 해당 유저의 PeerConnection 정리
  closePeerConnection(data.userId);
  // UI에서 연결 끊김 표시
  markUserDisconnected(data.userId);
});
```

---

### **2-2. user-reconnected**

이미 방에 참여 중이던 유저가 같은 userId로 재입장했을 때 같은 방의 다른 참가자에게 전송됩니다.
서버는 기존 소켓을 강제 종료하고 새 소켓으로 세션을 교체합니다.

**Direction**: Server → Client (Broadcast, 본인 제외)

**Payload**:

```tsx
interface UserReconnectedEvent {
  userId: string;     // 재연결된 사용자 UUID
  nickname: string;   // 닉네임
}
```

**예시**:

```jsx
socket.on("user-reconnected", (data) => {
  console.log(`${data.nickname}(${data.userId})님이 재연결되었습니다.`);

  // 기존 PeerConnection 정리 후 재연결
  closePeerConnection(data.userId);
  createOfferAndSend(data.userId);
});
```

---

### **2-3. user-kicked**

방장이 참가자를 강제퇴장시키면 같은 방의 **모든** 참가자(강퇴된 유저 포함)에게 전송됩니다.
강퇴된 유저는 이벤트 수신 후 서버에 의해 소켓이 자동 종료됩니다.

> **주의**: 강퇴된 유저의 소켓은 서버에서 자동으로 종료됩니다. `user-disconnected` 이벤트는 발생하지 않습니다.

**Direction**: Server → Client (Broadcast, 강퇴된 유저 포함)

**Payload**:

```tsx
interface UserKickedEvent {
  userId: string;     // 강퇴된 사용자 UUID
  nickname: string;   // 닉네임
}
```

**예시**:

```jsx
socket.on("user-kicked", (data) => {
  if (data.userId === myUserId) {
    // 내가 강퇴당함
    alert("방에서 강제퇴장되었습니다.");
    navigateToHome();
  } else {
    // 다른 유저가 강퇴됨
    console.log(`${data.nickname}(${data.userId})님이 강제퇴장되었습니다.`);
    closePeerConnection(data.userId);
    removeUserFromUI(data.userId);
  }
});
```

---

### **2-4. kick (강퇴 요청)**

방장이 특정 참가자를 강제퇴장시킵니다. 방장만 요청할 수 있으며, 성공 시 `user-kicked` 이벤트가 방 전체에 브로드캐스트됩니다.

**Direction**: Client → Server

**Payload**:

```tsx
interface KickParticipantRequest {
  roomCode: string;      // 방 코드
  requesterId: string;   // 요청자 UUID (방장)
  targetUserId: string;  // 강퇴 대상 UUID
}
```

**ACK**: `boolean` — `true`(성공), `false`(실패: 방장 아님, 대상 없음, 방 없음)

**예시**:

```jsx
socket.emit("kick", {
  roomCode: "615308",
  requesterId: hostUserId,      // 방장 userId
  targetUserId: "bbb-..."       // 강퇴 대상 userId
}, (ack) => {
  if (ack) {
    console.log("강퇴 성공");
    // user-kicked 이벤트로 UI 업데이트됨
  } else {
    console.log("강퇴 실패 (방장 아님 또는 대상 없음)");
  }
});
```

---

# offer answer ice-candidate는 소켓 연결한 사람들에게 내가 전달만해줌 (1대 1로)

## webrtc 이벤트  부가 설명

- 다른 이벤트들과 달리
    - 보낸 사람의 ID이름이 userId가아니라 senderId임에 유의
    - 1대1로 전달됨
    - 송신, 수신 이벤트가 같음

### **3. offer**

WebRTC SDP Offer를 특정 유저에게 전송합니다.

**Direction**: Client → Server → Client (1:1)

**Payload**:

```tsx
interface SignalMessage {
  roomCode: string;           // 방 코드
  senderId: string;           // 발신자 ID
  targetId: string;           // 수신자 ID
  payload: RTCSessionDescription;  // SDP Offer 그냥 아무객체넣어도 잘 넘겨줌
}

```

**예시**:

```jsx
// 발신
const offer = await peerConnection.createOffer();
await peerConnection.setLocalDescription(offer);

socket.emit("offer", {
  roomCode: "615308",
  senderId: "1c4301d1-2e2d-4641-b042-987ddb8cdbed",
  targetId: "a8b12e3f-aaaa-bbbb-cccc-123456789012",
  payload: offer
});
// 수신
socket.on("offer", async (data) => {
  if (data.targetId === myUserId) {
    await peerConnection.setRemoteDescription(
      new RTCSessionDescription(data.payload)
    );

    // Answer 생성 및 전송
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    socket.emit("answer", {
      roomCode: data.roomCode,
      senderId: myUserId,
      targetId: data.senderId,
      payload: answer
    });
  }
});

```

---

### **4. answer**

WebRTC SDP Answer를 특정 유저에게 전송합니다.

**Direction**: Client → Server → Client (1:1)

**Payload**:

```tsx
interface SignalMessage {
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: RTCSessionDescription;  // SDP Answer
}

```

**예시**:

```jsx
// 수신
socket.on("answer", async (data) => {
  if (data.targetId === myUserId) {
    await peerConnection.setRemoteDescription(
      new RTCSessionDescription(data.payload)
    );
  }
});

```

---

### **5. ice-candidate**

ICE Candidate를 특정 유저에게 전송합니다.

**Direction**: Client → Server → Client (1:1)

**Payload**:

```tsx
interface SignalMessage {
  roomCode: string;
  senderId: string;
  targetId: string;
  payload: {
    candidate: string;
    sdpMLineIndex: number;
    sdpMid: string;
  };
}

```

**예시**:

```jsx
// ICE Candidate 발생 시 전송
peerConnection.onicecandidate = (event) => {
  if (event.candidate) {
    socket.emit("ice-candidate", {
      roomCode: "ABC123",
      senderId: myUserId,
      targetId: remoteUserId,
      payload: {
        candidate: event.candidate.candidate,
        sdpMLineIndex: event.candidate.sdpMLineIndex,
        sdpMid: event.candidate.sdpMid
      }
    });
  }
};

// 수신
socket.on("ice-candidate", async (data) => {
  if (data.targetId === myUserId && data.payload.candidate) {
    await peerConnection.addIceCandidate(
      new RTCIceCandidate(data.payload)
    );
  }
});

```

---

## **연결 흐름**

### **시나리오 1: 2명 연결 (A → B)**

```
A                          Server                         B
│                            │                            │
│──── connect ──────────────►│                            │
│                            │                            │
│──── join ─────────────────►│                            │
│◄─── ACK(success) ─────────│                            │
│                            │                            │
│                            │◄─────────── connect ───────│
│                            │                            │
│                            │◄─────────── join ──────────│
│                            │──── ACK(success) ─────────►│
│                            │                            │
│◄─── user-joined (B) ───────│                            │
│                            │                            │
│──── offer (to B) ─────────►│──── offer ────────────────►│
│                            │                            │
│◄─── answer ────────────────│◄─── answer (to A) ─────────│
│                            │                            │
│◄─── ice-candidate ────────►│◄───► ice-candidate ───────►│
│                            │                            │
│◄═══════════ P2P Connected (Video/Audio) ═══════════════►│

```

### **시나리오 2: 3명 연결 (A, B 연결 후 C 입장)**

```
A                    Server                   B                    C
│                      │                      │                    │
│◄═══ P2P Connected ══►│◄═══ P2P Connected ══►│                    │
│                      │                      │                    │
│                      │                      │◄──── connect ──────│
│                      │                      │                    │
│                      │◄────────────────────────── join ──────────│
│                      │────────────────────────── ACK(success) ──►│
│                      │                      │                    │
│◄── user-joined(C) ───│─── user-joined(C) ──►│                    │
│                      │                      │                    │
│─── offer (to C) ────►│─── offer ───────────────────────────────►│
│                      │                      │                    │
│                      │◄── offer (to C) ─────│                    │
│                      │─────────────────────────── offer ────────►│
│                      │                      │                    │
│◄────────────────────────────────────────────────── answer ───────│
│                      │                      │                    │
│                      │◄────────────────────────── answer ────────│
│                      │─── answer ──────────►│                    │
│                      │                      │                    │
│◄═════════════════ P2P Connected (A-C) ══════════════════════════►│
│                      │◄════════════ P2P Connected (B-C) ════════►│

```

모든 참가자가 서로 직접 연결됩니다.

### **시나리오 3: 재연결 (A가 끊겼다가 재입장)**

```
A(old)               Server                   B                A(new)
│                      │                      │                    │
│◄═══ P2P Connected ══►│◄═══ P2P Connected ══►│                    │
│                      │                      │                    │
│     (연결 끊김)       │                      │                    │
│ ✕ ──────────────────►│                      │                    │
│                      │                      │                    │
│                      │◄── user-disconnected ────────────────────│
│                      │── user-disconnected ─►│                   │
│                      │                      │                    │
│                      │◄────────────────────────── join(A) ───────│
│                      │  (기존 세션 감지 → 재연결 처리)            │
│                      │──────────────────────── ACK(success) ────►│
│                      │                      │                    │
│                      │── user-reconnected ──►│                    │
│                      │                      │                    │
│                      │                      │─── offer(to A) ───►│
│                      │                      │                    │
│                      │                      │◄── answer ─────────│
│                      │                      │                    │
│                      │◄════════════ P2P Connected (B-A) ════════►│

```

---

## **move - 참가자 위치 이동**

대기실/촬영 화면에서 사용자가 마우스로 자신의 위치를 이동할 때 사용합니다. 서버는 좌표를 메모리에 저장하고, 같은 방의 다른 참가자 전원에게 브로드캐스트합니다.

### **Client -> Server**

**이벤트명:** `move`

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `roomCode` | String | O | 방 코드 (6자리) |
| `userId` | String | O | 이동한 사용자 ID |
| `x` | Double | O | X 좌표 |
| `y` | Double | O | Y 좌표 |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "x": 320.5,
  "y": 180.0
}

```

### **Server -> Client (브로드캐스트)**

**이벤트명:** `move-updated`

**수신 대상:** 같은 방의 모든 참가자

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `roomCode` | String | 방 코드 |
| `userId` | String | 이동한 사용자 ID |
| `x` | Double | X 좌표 |
| `y` | Double | Y 좌표 |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "x": 320.5,
  "y": 180.0
}

```

---

## **resize - 참가자 크기 변경**

촬영부스에서 사용자가 자신의 크기를 조절할 때 사용합니다. 서버는 크기를 Redis에 저장하고, 같은 방의 다른 참가자 전원에게 브로드캐스트합니다.

### **Client -> Server**

**이벤트명:** `resize`

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `roomCode` | String | O | 방 코드 (6자리) |
| `userId` | String | O | 크기 변경한 사용자 ID |
| `width` | Double | O | 너비 |
| `height` | Double | O | 높이 |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "width": 320,
  "height": 180
}
```

### **Server -> Client (브로드캐스트)**

**이벤트명:** `resize-updated`

**수신 대상:** 같은 방의 참가자 (발신자 제외)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `roomCode` | String | 방 코드 |
| `userId` | String | 크기 변경한 사용자 ID |
| `width` | Double | 너비 |
| `height` | Double | 높이 |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "width": 320,
  "height": 180
}
```

**예시:**

```jsx
// 크기 변경 전송
socket.emit("resize", {
  roomCode: "482910",
  userId: myUserId,
  width: 320,
  height: 180
});

// 크기 변경 수신
socket.on("resize-updated", (data) => {
  console.log(`${data.userId} 크기 변경: ${data.width}x${data.height}`);
  updateUserSize(data.userId, data.width, data.height);
});
```

---

## **ready - 준비 상태 변경**

참가자가 준비 완료/해제 상태를 변경할 때 사용합니다. 서버는 상태를 저장하고, 같은 방의 모든 참가자에게 브로드캐스트합니다.

### **Client -> Server**

**이벤트명:** `ready`

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `roomCode` | String | O | 방 코드 (6자리) |
| `userId` | String | O | 사용자 ID |
| `ready` | Boolean | O | 준비 상태 (true/false) |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "ready": true
}
```

### **Server -> Client (브로드캐스트)**

**이벤트명:** `ready-updated`

**수신 대상:** 같은 방의 모든 참가자

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `roomCode` | String | 방 코드 |
| `userId` | String | 사용자 ID |
| `ready` | Boolean | 준비 상태 |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "ready": true
}
```

**예시:**

```jsx
// 준비 상태 전송
socket.emit("ready", {
  roomCode: "482910",
  userId: myUserId,
  ready: true
});

// 준비 상태 수신
socket.on("ready-updated", (data) => {
  console.log(`${data.userId} 준비 상태: ${data.ready}`);
});
```

---

## **z-index - 레이어 순서 변경**

사용자가 레이어 순서를 변경(드래그 앤 드롭)했을 때 사용합니다. 서버는 레이어 순서를 메모리에 저장하고, 같은 방의 다른 참가자 전원에게 브로드캐스트합니다.

### **Client -> Server**

**이벤트명:** `z-index`

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `roomCode` | String | O | 방 코드 (6자리) |
| `userId` | String | O | 변경을 요청한 사용자 ID |
| `layers` | LayerInfo[] | O | 전체 레이어 순서 배열 |

**LayerInfo 객체:**

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `userId` | String | O | 사용자 UUID |
| `type` | String | O | 레이어 타입 ("user", "bg", "ai") |
| `nickname` | String | X | 닉네임 (표시용) |
| `zIndex` | Integer | O | z-index (0 = 맨 위, 숫자 클수록 아래) |

```json
{
  "roomCode": "482910",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "layers": [
    { "userId": "550e8400-e29b-41d4-a716-446655440000", "type": "user", "nickname": "홍길동", "zIndex": 0 },
    { "userId": "a8b12e3f-aaaa-bbbb-cccc-123456789012", "type": "user", "nickname": "김철수", "zIndex": 1 }
  ]
}
```

### **Server -> Client (브로드캐스트)**

**이벤트명:** `z-index-updated`

**수신 대상:** 같은 방의 참가자 (발신자 제외)

동일한 구조를 전달합니다.

**예시:**

```jsx
// 레이어 순서 변경 전송
socket.emit("z-index", {
  roomCode: "482910",
  userId: myUserId,
  layers: [
    { userId: "user-a-uuid", type: "user", nickname: "홍길동", zIndex: 0 },
    { userId: "user-b-uuid", type: "user", nickname: "김철수", zIndex: 1 }
  ]
});

// 레이어 순서 변경 수신
socket.on("z-index-updated", (data) => {
  console.log(`${data.userId}가 레이어 순서를 변경했습니다.`);
  // data.layers로 UI 업데이트
});
```

---

## **범용 이벤트 (Generic Events)**

프론트엔드가 자유롭게 `eventType`을 정의하여 사용할 수 있는 범용 이벤트입니다. 서버는 상태를 저장하지 않고 그대로 릴레이합니다. 새로운 실시간 기능 추가 시 백엔드 코드 수정 없이 프론트에서 `eventType`과 `payload`만 정의하면 됩니다.

### **공통 Payload**

```tsx
interface GenericEventRequest {
  roomCode: string;      // 방 코드 (6자리)
  senderId: string;      // 발신자 UUID
  targetId: string;      // 수신자 UUID (send-to에서만 필수)
  eventType: string;     // 수신자에게 전달될 이벤트명 (프론트가 자유롭게 정의)
  payload: any;          // 임의 데이터
}
```

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `roomCode` | String | O | 방 코드 (6자리) |
| `senderId` | String | O | 발신자 UUID |
| `targetId` | String | `send-to`에서만 필수 | 수신자 UUID |
| `eventType` | String | O | 수신자에게 전달될 Socket.IO 이벤트명 |
| `payload` | Object | O | 임의 데이터 |

---

### **8. send-to**

특정 유저 1명에게 이벤트를 전달합니다. offer/answer/ice-candidate와 동일한 1:1 전달 패턴입니다.

**Direction**: Client → Server → Client (1:1)

**예시**:

```jsx
// 발신
socket.emit("send-to", {
  roomCode: "615308",
  senderId: myUserId,
  targetId: "a8b12e3f-aaaa-bbbb-cccc-123456789012",
  eventType: "filter-changed",
  payload: { filter: "sepia", intensity: 0.8 }
});

// 수신 - eventType 값이 이벤트명으로 사용됨
socket.on("filter-changed", (data) => {
  console.log(data.senderId, data.payload.filter);
});
```

---

### **9. send-all**

같은 방의 모든 참가자에게 이벤트를 브로드캐스트합니다. (본인 포함)

**Direction**: Client → Server → Client (Broadcast, 본인 포함)

**특수 처리**: `eventType`이 `"stage-change"`인 경우, 서버가 Redis에 stage 값을 저장합니다. 이후 재연결 시 join ACK의 `currentStage`로 반환됩니다.

**예시**:

```jsx
// 발신
socket.emit("send-all", {
  roomCode: "615308",
  senderId: myUserId,
  eventType: "timer-sync",
  payload: { remaining: 30 }
});

// 수신 - 본인 포함 모든 참가자가 받음
socket.on("timer-sync", (data) => {
  console.log(data.senderId, data.payload.remaining);
});
```

**stage-change 예시** (서버에 stage 저장):

```jsx
// stage 변경 시 - 서버가 Redis에 저장함
socket.emit("send-all", {
  roomCode: "615308",
  senderId: myUserId,
  eventType: "stage-change",      // ⚠️ "state-change" 아님!
  payload: { stage: "select-bg" }
});

// 수신
socket.on("stage-change", (data) => {
  setCurrentStage(data.payload.stage);
});
```

---

### **10. send-others**

같은 방의 다른 참가자에게 이벤트를 브로드캐스트합니다. (본인 제외)

**Direction**: Client → Server → Client (Broadcast, 본인 제외)

**예시**:

```jsx
// 발신
socket.emit("send-others", {
  roomCode: "615308",
  senderId: myUserId,
  eventType: "test-event",
  payload: {
    "something": "val",
    "else": [1, 2, 3, 4]
  }
});

// 수신 - 발신자를 제외한 같은 방 참가자만 받음
socket.on("test-event", (data) => {
  console.log(data.senderId, data.payload);
});
```

---

## ACK

모든 이벤트는 ACK를 지원합니다. 이벤트별 ACK 동작이 다릅니다:

### **join ACK**

join 이벤트는 `JoinAckResponse` 객체를 ACK로 반환합니다. 성공/실패 여부와 상세 정보를 포함합니다.

아래처럼옴
```
{
    "success": true,
    "message": "재연결 성공",
    "participants": [
        {
            "userId": "1279656c-b399-42c5-8294-a659df5359c3",
            "nickname": "comment2",
            "ready": false,
            "connected": true,
            "x": 0,
            "y": 0,
            "host": true
        },
        {
            "userId": "2279656c-b399-42c5-8294-a659df5359c1",
            "ready": false,
            "connected": true,
            "x": 0,
            "y": 0,
            "host": false
        }
    ],
    "currentStage": "select-bg2334",
    "layers": [
        {
            "userId": "1c4301d1-2e2d-4641-b042-987ddb8cdbe1",
            "type": "user",
            "nickname": "홍길동",
            "zIndex": 0
        },
        {
            "userId": "1c4301d1-2e2d-4641-b042-987ddb8cdbe2",
            "type": "user",
            "nickname": "김철수",
            "zIndex": 1
        }
    ]
}
```

```jsx
socket.emit("join", { roomCode, userId, nickname }, (ack) => {
  if (ack.success) {
    // ack.message = "입장 성공" 또는 "재연결 성공"
    // ack.participants = [{ userId, nickname, isHost, ready, connected, x, y, width, height }, ...]
    // ack.currentStage = "waiting-room" | "select-bg" | ... (현재 진행 단계)
    // ack.layers = [{ userId, type, nickname, zIndex }, ...] (레이어 순서)
  } else {
    // ack.reason = "ROOM_NOT_FOUND" | "ROOM_FULL" | "INVALID_ROOM_STATUS" | "INTERNAL_ERROR"
    // ack.message = 사용자에게 표시할 메시지
  }
});
```

### **kick ACK**

kick 이벤트는 boolean 값으로 ACK가 반환됩니다. `true`는 강퇴 성공, `false`는 실패(방장 아님, 대상 없음, 방 없음)를 의미합니다.

```jsx
socket.emit("kick", { roomCode, requesterId, targetUserId }, (ack) => {
  // ack: true (성공) / false (실패)
});
```

### **기타 이벤트 ACK (move, resize, ready, z-index, offer, answer, ice-candidate, send-to, send-all, send-others)**

boolean 값으로 ACK가 반환됩니다. `true`는 서버 처리 성공, `false`는 실패를 의미합니다.

> 주의: ID 같은거 틀리게 입력해도 형식만 맞으면 현재 true를 반환함. 제대로 서버에 반영(+ 다른사람에게 전송) 되는것은 join → user-joined 같이 약속된 응답이 올때 성공했다고 믿어야함.


**SessionInfo 필드** (Redis + 인메모리 하이브리드 관리):

| 필드 | 타입 | 저장 위치 | 설명 |
|------|------|----------|------|
| userId | String | Redis | 사용자 ID |
| sessionId | String | Redis | Socket.IO 세션 ID |
| nickname | String | Redis | 닉네임 |
| client | SocketIOClient | 인메모리 | 소켓 클라이언트 객체 (직렬화 불가) |
| ready | Boolean | Redis + DB | 준비 상태 (기본값: false) |
| x | Double | Redis | X 좌표 (기본값: 0.0) |
| y | Double | Redis | Y 좌표 (기본값: 0.0) |
| width | Double | Redis | 너비 (기본값: 1.0) |
| height | Double | Redis | 높이 (기본값: 1.0) |

**Redis 키 구조** (참고용):

| 키 패턴 | 설명 | TTL |
|---------|------|-----|
| `room:session:{roomCode}:stage` | 현재 진행 단계 | 24시간 |
| `room:session:{roomCode}:hostId` | 방장 ID | 24시간 |
| `room:session:{roomCode}:users:{userId}` | 사용자 세션 데이터 | 24시간 |
| `room:session:{roomCode}:layers` | 레이어 순서 | 24시간 |

> 모든 키는 24시간 TTL이 설정되며, 방의 모든 참가자가 나가면 즉시 삭제됩니다.




## 설계 고민들
-  room개념 내가 구현하는게맞나?
netty에서 지원하는 룸개념으로 broadcast 가능한데?

- SignalingEventHandler분리? 이벤트가 이거보다더 많아지면. 근데 어차피 다 합쳐도 7개임

- 웹소켓으로 주고받는걸 저장을 DB는 물론이고 메모리에조차 들고있을 필요가 없을것같다
-> 이제부터 필요한 저장은 메모리에 하고 DB는 패스, 웹소켓 이벤트만 구현하기로 결정

TODO: nickname 빼야하지 않을까?
아래와 동일
TODO: join을 제외한 이벤트 roomCode 필요한가? 서버도 이미 알고있는데?
roomCode 매핑을 이미 가지고 있기 때문에, 클라이언트가 roomCode를 매번 보낼 필요가 없습니다
-> 바꿔도 되지만 우리가 웹소켓 트래픽을 줄여야할정도의 인원이 아니고, 바꿀 시간도 없고, 디버깅용으로 쓸수있으니 놔둔다.


# z-index spec 고민

1. USER_JOINED / USER_LEFT 이벤트 (섹션 2, 3 전체)
이미 join → user-joined 이벤트가 존재합니다. 레이어 추가/제거를 여기에 얹으면 되고, 별도 이벤트를 만들 필요 없습니다. 사용자가 이미 참여된 상태를 가정한다고 했으니 완전히 후순위입니다.

2. Timestamp 기반 충돌 해결
2~5명 규모에서 레이어 순서 충돌은 극히 드뭅니다. 서버는 마지막으로 받은 것을 그대로 브로드캐스트하면 됩니다. timestamp 필드는 빼도 됩니다.

3. insertPosition 필드
입장 시 삽입 위치를 별도로 알려주는 건 과잉입니다. 전체 배열을 보내면 프론트가 알아서 렌더링합니다.

4. name 필드
서버가 이미 join 시점에 nickname을 알고 있고, 레이어 순서만 동기화하면 됩니다. 표시명은 프론트가 로컬에서 매핑하면 됩니다.

5. 에러 응답 체계 (400, 403, 404)
기존 시스템도 "ID 틀려도 형식만 맞으면 true 반환"하고 있습니다. 검증 로직은 후순위입니다.

6. LayerInfo.type 필드 ("user", "bg", "ai")
배경/AI 레이어까지 관리하는 건 확장 기능입니다. 우선은 유저 레이어의 z-index 순서만 동기화하면 충분합니다.

-> LayerInfo.type에 type, nickname은 넣습니다
