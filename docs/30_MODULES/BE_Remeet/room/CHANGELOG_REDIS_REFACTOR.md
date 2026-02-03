# Redis 기반 방 상태 관리 변경사항

> 프론트엔드 공유용 — Redis 기반 실시간 상태 관리 리팩토링

---

## 요약

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| ready 상태 저장 | 인메모리만 (서버 재시작 시 유실) | **Redis + DB 동기화** |
| join ACK 응답 | participants만 | **+ currentStage, layers, x, y** |
| 방 초기 stage | 없음 (null) | **"waiting-room" 자동 설정** |
| 재연결 시 상태 | 참가자 목록만 복원 | **stage, layers, 좌표까지 복원** |
| 방장 정보 | DB에서만 조회 | **Redis에도 hostId 저장** |

---

## 1. join ACK 응답 변경

### 변경 전

```tsx
interface JoinAckResponse {
  success: boolean;
  reason?: string;
  message: string;
  participants?: Participant[];
}

interface Participant {
  userId: string;
  nickname: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
}
```

### 변경 후

```tsx
interface JoinAckResponse {
  success: boolean;
  reason?: string;
  message: string;
  participants?: Participant[];
  currentStage?: string;      // ✨ 신규
  layers?: LayerInfo[];       // ✨ 신규
}

interface Participant {
  userId: string;
  nickname: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  x?: number;                 // ✨ 신규 (좌표)
  y?: number;                 // ✨ 신규 (좌표)
}

interface LayerInfo {
  userId: string;
  type: string;               // "user" | "background" 등
  nickname: string;
  zIndex: number;
}
```

### 응답 예시

```json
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
    "currentStage": "select-bg",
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

---

## 2. currentStage 값

방의 현재 진행 단계를 나타냅니다. 프론트엔드의 SessionStage와 동일합니다.

| stage | 설명 |
|-------|------|
| `waiting-room` | 대기실 (기본값, 방장 join 시 자동 설정) |
| `select-avatar` | 아바타 선택 |
| `select-bg` | 배경 선택 |
| `waiting-booth` | 부스 대기 |
| `booth` | 부스 촬영 |
| `decorate` | 꾸미기 |
| `result` | 결과 |

### stage 변경 이벤트

프론트엔드에서 stage를 변경할 때 `send-all` 이벤트로 전송하면 서버가 Redis에 저장합니다.

```jsx
socket.emit("send-all", {
  roomCode: "615308",
  senderId: "aaa-...",
  eventType: "stage-change",      // ⚠️ "state-change" 아님!
  payload: { stage: "select-bg" }
}, (ack) => {
  console.log(ack);  // true
});
```

> **주의**: `eventType`은 `"stage-change"`입니다. `"state-change"`가 아닙니다!

---

## 3. 재연결 시 상태 복원

사용자가 연결이 끊긴 후 다시 join하면 서버가 현재 방 상태를 모두 반환합니다.

### 재연결 흐름

```
1. 유저 A 연결 끊김
2. 유저 A가 같은 userId로 다시 join
3. 서버가 Redis에서 상태 조회
4. ACK 응답:
   - participants (ready, x, y 포함)
   - currentStage (현재 단계)
   - layers (z-index 순서)
5. 프론트엔드가 이 정보로 화면 복원
```

### 프론트엔드 처리 예시

```jsx
socket.emit("join", { roomCode, userId, nickname }, (ack) => {
  if (ack.success) {
    // 1. 참가자 목록 렌더링 (좌표 포함)
    ack.participants.forEach(p => {
      renderParticipant(p.userId, p.nickname, p.x, p.y);
    });

    // 2. 현재 stage로 화면 이동
    if (ack.currentStage) {
      setCurrentStage(ack.currentStage);
    }

    // 3. 레이어 순서 복원
    if (ack.layers && ack.layers.length > 0) {
      ack.layers.forEach(layer => {
        setLayerZIndex(layer.userId, layer.zIndex);
      });
    }
  }
});
```

---

## 4. ready 상태 동기화 (버그수정완료)

이제 ready 상태가 Redis와 DB에 동시에 저장됩니다.
따로 프론트엔드 변경 필요 없음


---

## 5. 좌표(x, y) 저장

`move` 이벤트로 전송한 좌표가 Redis에 저장되어 재연결 시 복원됩니다.

따로 프론트엔드 변경 필요 없음


---

## 6. z-index (layers) 저장

`z-index` 이벤트로 전송한 레이어 순서가 Redis에 저장되어 재연결 시 복원됩니다.

### 프론트엔드 변경 필요 없음
기존 `z-index` 이벤트 사용법은 동일합니다.

```jsx
socket.emit("z-index", {
  roomCode: "615308",
  userId: "aaa-...",
  layers: [
    { userId: "aaa-...", type: "user", nickname: "홍길동", zIndex: 0 },
    { userId: "bbb-...", type: "user", nickname: "김철수", zIndex: 1 }
  ]
}, (ack) => {
  console.log(ack);  // true
});
```

> **주의**: `zIndex` 필드명은 camelCase입니다.

---

## 7. 프론트엔드 체크리스트

근데 필드 수정이 아닌 추가라서안해도 별 문제는 없을지도?


### 새로 추가해야 할 것 
- [ ] **재연결 시 상태 복원 로직**: join ACK의 currentStage, layers로 화면 복원

### 변경 불필요

- join 전송 payload (`roomCode`, `userId`, `nickname`)
- ready, move, z-index 이벤트 전송 방식
- offer/answer/ice-candidate
- send-to, send-all, send-others

---

## 8. Redis 키 구조 (참고용)

```
room:session:{roomCode}:stage       → "waiting-room"
room:session:{roomCode}:hostId      → "aaa-..."
room:session:{roomCode}:users:{id}  → { userId, sessionId, nickname, ready, x, y }
room:session:{roomCode}:layers      → [{ userId, type, nickname, zIndex }, ...]
```

모든 키는 **24시간 TTL**이 설정되어 있으며, 방의 모든 참가자가 나가면 즉시 삭제됩니다.

---

## 9. 타임라인

| 날짜 | 변경 내용 |
|------|----------|
| 2026-02-03 | Redis 기반 상태 관리 리팩토링 완료 |
