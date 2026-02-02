# WebSocket Join/Disconnect 변경사항

> 프론트엔드 공유용 — 회의 결과 반영하여 백엔드 WebSocket 시그널링 변경

---

## 요약

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| join ACK | `true` / `false` (boolean) | `JoinAckResponse` 객체 (참가자 목록 포함) |
| join 실패 처리 | 없음 (항상 true) | 사유 코드 반환 (`ROOM_NOT_FOUND`, `ROOM_FULL` 등) |
| user-joined 수신 대상 | 방 전체 (본인 포함) | **본인 제외** (본인은 ACK로 수신) |
| user-disconnected | 없음 | **신규** — 연결 끊김 시 자동 broadcast |
| user-reconnected | 없음 | **신규** — 같은 userId 재입장 시 broadcast |
| 재입장 처리 | 없음 | 기존 소켓 강제 종료 → 새 소켓으로 세션 교체 |
| 방 인원 제한 | 없음 | **최대 3명** |
| 방 상태 검증 | 없음 | WAITING 상태만 입장 가능 |
| user-kicked | 없음 | **신규** — 방장이 참가자를 강제퇴장 |
| 방 생성 인증 | UUID.randomUUID() (임시) | **@Login** — JWT 인증된 사용자 ID 사용 |

---

## 1. join 이벤트 변경

### 전송 (변경 없음)

```jsx
socket.emit("join", {
  roomCode: "615308",
  userId: "1c4301d1-2e2d-4641-b042-987ddb8cdbed",
  nickname: "홍길동"
}, (ack) => {
  // ← 여기가 바뀜 (아래 참고)
});
```

### ACK 응답 (변경됨)

기존에는 `true`/`false` boolean이었지만, 이제 **객체**가 반환됩니다.

```tsx
interface JoinAckResponse {
  success: boolean;            // 성공 여부
  reason?: string;             // 실패 사유 코드 (실패 시에만)
  message: string;             // 상세 메시지 (한국어)
  participants?: Participant[];  // 현재 방 참가자 목록 (성공 시에만)
}

interface Participant {
  userId: string;       // 사용자 UUID
  nickname: string;     // 닉네임
  isHost: boolean;      // 방장 여부
  ready: boolean;       // 준비 상태
  connected: boolean;   // 현재 연결 상태
}
```

### ACK 성공 예시

```jsx
socket.emit("join", { roomCode, userId, nickname }, (ack) => {
  if (ack.success) {
    console.log(ack.message);  // "입장 성공" 또는 "재연결 성공"
    console.log(ack.participants);
    // [
    //   { userId: "aaa-...", nickname: "홍길동", isHost: true, ready: false, connected: true },
    //   { userId: "bbb-...", nickname: "김철수", isHost: false, ready: true, connected: true }
    // ]
  }
});
```

### ACK 실패 예시

```jsx
socket.emit("join", { roomCode, userId, nickname }, (ack) => {
  if (!ack.success) {
    console.log(ack.reason);   // "ROOM_NOT_FOUND" | "ROOM_FULL" | "INVALID_ROOM_STATUS" | "INTERNAL_ERROR"
    console.log(ack.message);  // "존재하지 않는 방입니다." 등
  }
});
```

### 실패 사유 코드

| reason | 의미 | 프론트 대응 제안 |
|--------|------|-----------------|
| `ROOM_NOT_FOUND` | 존재하지 않는 방 코드 | "방을 찾을 수 없습니다" 안내 |
| `ROOM_FULL` | 인원 가득 참 (최대 3명) | "방이 가득 찼습니다" 안내 |
| `INVALID_ROOM_STATUS` | WAITING 상태가 아닌 방 | "현재 입장할 수 없는 방입니다" 안내 |
| `INTERNAL_ERROR` | 서버 오류 | "잠시 후 다시 시도해주세요" 안내 |

---

## 2. user-joined 변경

### 변경 전
- 방 전체에 broadcast (본인 포함)
- payload가 `JoinRoomRequest` 그대로 (roomCode, userId, nickname)

### 변경 후
- **본인 제외** broadcast (입장한 사람은 ACK로 결과 수신)
- payload가 `UserJoinedEvent`로 변경

```tsx
// 변경 전
interface JoinRoomRequest {
  roomCode: string;
  userId: string;
  nickname: string;
}

// 변경 후
interface UserJoinedEvent {
  userId: string;     // 입장한 사용자 UUID
  nickname: string;   // 입장한 사용자 닉네임
}
```

> **주의**: `roomCode` 필드가 빠졌습니다. 기존에 `data.roomCode`를 사용하고 있었다면 수정이 필요합니다.

```jsx
socket.on("user-joined", (data) => {
  console.log(`${data.nickname}(${data.userId})님이 입장했습니다.`);
  // 기존 참가자가 새 유저에게 Offer 생성
  createOfferAndSend(data.userId);
});
```

---

## 3. user-disconnected (신규)

유저의 소켓 연결이 끊기면 서버가 자동으로 같은 방의 다른 참가자에게 이 이벤트를 보냅니다.
**프론트에서 별도로 보내는 것이 아니라, 서버가 disconnect 감지 시 자동 발생합니다.**

```tsx
interface UserDisconnectedEvent {
  userId: string;     // 연결 끊긴 사용자 UUID
  nickname: string;   // 닉네임
  reason: string;     // 사유 (현재 "CONNECTION_LOST" 고정)
}
```

### 수신 처리 예시

```jsx
socket.on("user-disconnected", (data) => {
  console.log(`${data.nickname}님의 연결이 끊겼습니다. (${data.reason})`);

  // 1. 해당 유저의 PeerConnection 정리
  closePeerConnection(data.userId);

  // 2. UI 업데이트 (연결 끊김 표시)
  markUserDisconnected(data.userId);
});
```

---

## 4. user-reconnected (신규)

이미 방에 있던 유저가 같은 `userId`로 다시 join하면 **재연결**로 처리됩니다.
서버는 기존 소켓을 강제 종료하고, 새 소켓으로 세션을 교체한 뒤 이 이벤트를 broadcast합니다.

```tsx
interface UserReconnectedEvent {
  userId: string;     // 재연결된 사용자 UUID
  nickname: string;   // 닉네임
}
```

### 수신 처리 예시

```jsx
socket.on("user-reconnected", (data) => {
  console.log(`${data.nickname}님이 재연결되었습니다.`);

  // 1. 기존 PeerConnection 정리
  closePeerConnection(data.userId);

  // 2. 새로 Offer 생성하여 WebRTC 재연결
  createOfferAndSend(data.userId);
});
```

---

## 5. 재입장(Reconnection) 흐름 상세

```
1. 유저 A가 방에 접속 중 (소켓 연결 상태)
2. 네트워크 문제 등으로 연결 끊김
   → 서버가 감지 → 다른 참가자에게 "user-disconnected" broadcast
3. 유저 A가 새 소켓으로 같은 userId를 사용하여 "join" 전송
4. 서버가 기존 세션 감지:
   a. 기존 소켓 강제 종료
   b. 새 소켓으로 세션 교체
   c. DB 연결 상태 복원
5. ACK 반환: { success: true, message: "재연결 성공", participants: [...] }
6. 다른 참가자에게 "user-reconnected" broadcast
7. 기존 참가자가 새 Offer를 보내서 WebRTC 재연결
```

### 시퀀스 다이어그램

```
A(old)               Server                   B                A(new)
│                      │                      │                    │
│◄═══ P2P Connected ══►│◄═══ P2P Connected ══►│                    │
│                      │                      │                    │
│     (연결 끊김)       │                      │                    │
│ ✕ ──────────────────►│                      │                    │
│                      │── user-disconnected ─►│                   │
│                      │                      │                    │
│                      │◄────────────────────────── join(A) ───────│
│                      │──────────────────────── ACK(success) ────►│
│                      │                      │                    │
│                      │── user-reconnected ──►│                    │
│                      │                      │                    │
│                      │                      │─── offer(to A) ───►│
│                      │                      │◄── answer ─────────│
│                      │                      │                    │
│                      │◄════════════ P2P Connected (B-A) ════════►│
```

---

## 6. user-kicked (신규)

방장이 참가자를 강제퇴장시키면 서버가 방 전체에 이 이벤트를 broadcast합니다.
강퇴된 유저도 이벤트를 수신한 후 소켓이 종료됩니다.

```tsx
interface UserKickedEvent {
  userId: string;     // 강퇴된 사용자 UUID
  nickname: string;   // 닉네임
}
```

### 강퇴 요청 (방장만 가능)

```jsx
socket.emit("kick", {
  roomCode: "615308",
  requesterId: "aaa-...",     // 방장 userId
  targetUserId: "bbb-..."    // 강퇴 대상 userId
}, (ack) => {
  // ack: true (성공) / false (실패 - 방장 아님, 대상 없음 등)
});
```

### 수신 처리 예시

```jsx
socket.on("user-kicked", (data) => {
  if (data.userId === myUserId) {
    // 내가 강퇴당함
    alert("방에서 강제퇴장되었습니다.");
    navigateToHome();
  } else {
    // 다른 유저가 강퇴됨
    console.log(`${data.nickname}님이 강제퇴장되었습니다.`);
    closePeerConnection(data.userId);
    removeUserFromUI(data.userId);
  }
});
```

> **주의**: 강퇴된 유저의 소켓은 서버에서 자동으로 종료됩니다. `user-disconnected` 이벤트는 발생하지 않습니다.

---

## 7. 프론트엔드 체크리스트

### 반드시 수정해야 할 것

- [ ] **join ACK 처리**: `(ack) => { ... }` 콜백에서 boolean이 아닌 객체로 처리
  - `ack.success`로 성공/실패 판단
  - 성공 시 `ack.participants`로 참가자 목록 렌더링
  - 실패 시 `ack.reason`에 따라 에러 메시지 표시
- [ ] **user-joined payload 변경**: `data.roomCode` 사용 부분 제거 (더 이상 포함 안 됨)

### 새로 추가해야 할 것

- [ ] **user-disconnected 리스너 등록**: 연결 끊긴 유저의 PeerConnection 정리 + UI 표시
- [ ] **user-reconnected 리스너 등록**: 기존 PeerConnection 정리 후 Offer 재생성
- [ ] **user-kicked 리스너 등록**: 강퇴 당한 경우 홈으로 이동, 다른 유저 강퇴 시 UI 정리
- [ ] **kick 이벤트 전송 (방장 UI)**: 방장만 강퇴 버튼 표시, kick 이벤트 emit

### 방 생성 관련 (REST API)

- [ ] **방 생성 시 JWT 인증 필수**: 로그인 상태에서만 방 생성 가능
- [ ] **hostId 저장**: 응답의 `hostId`를 저장해두면 강퇴 기능에서 `requesterId`로 사용

### 참고 (변경 불필요)

- join 전송 payload는 기존과 동일 (`roomCode`, `userId`, `nickname`)
- offer/answer/ice-candidate는 변경 없음
- move, ready, z-index, send-to, send-all, send-others는 변경 없음
- 기존 boolean ACK를 사용하는 이벤트들(move, ready 등)은 그대로 boolean 반환

---

## 8. 방 생성 인증 변경

### 변경 전 (임시 구현)
- 방 생성 시 `UUID.randomUUID()`로 hostId를 임의 생성
- 인증 없이 누구나 방 생성 가능

### 변경 후
- **JWT 인증 필수**: 방 생성 API 호출 시 `access_token` 쿠키 필요
- **hostId = 로그인 사용자 ID**: JWT에서 추출한 `memberId`가 자동으로 hostId로 설정됨

```
POST /api/v1/rooms
Cookie: access_token=<JWT 토큰>

{
  "totalCuts": 4
}
```

### 응답

```json
{
  "success": true,
  "message": "방이 생성되었습니다.",
  "data": {
    "id": "550e8400-...",
    "roomCode": "615308",
    "hostId": "a1b2c3d4-...",   // ← JWT에서 추출된 memberId
    "status": "WAITING",
    "totalCuts": 4,
    ...
  }
}
```

> **참고**: 강퇴(kick) 기능에서 `requesterId`는 이 `hostId`와 일치해야 합니다.

---

## 9. 방 상태(RoomStatus) 참고

| 상태 | 설명 | 입장 가능 |
|------|------|----------|
| `WAITING` | 대기 중 | O |
| `IN_BOOTH` | 부스 진입 (신규) | X |
| `SHOOTING` | 촬영 중 | X |
| `FINISHED` | 완료 | X |
| `FAILED` | 실패 | X |

`WAITING` 상태가 아닌 방에 join 시도하면 `INVALID_ROOM_STATUS` 사유로 실패합니다.
