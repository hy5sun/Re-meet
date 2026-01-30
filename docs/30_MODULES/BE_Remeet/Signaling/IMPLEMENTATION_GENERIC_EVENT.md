# 범용 WebSocket 이벤트 구현

## Background / Context

프론트엔드 요구사항이 추가될 때마다 백엔드에 전용 이벤트(DTO + 핸들러 + 서비스 메서드)를 만들어야 하는 구조였다. 실제로 기존 이벤트들(`move`, `ready`, `z-index`)은 서버에서 상태를 저장하거나 검증하지 않고 그대로 릴레이하는 패턴이 대부분이다.

프론트가 새로운 실시간 동기화 기능(예: 카메라 필터 변경, 타이머 동기화 등)을 추가할 때마다 백엔드 코드를 수정하는 것은 비효율적이며, `SignalingEventHandler`의 크기가 계속 커지는 문제도 있었다.

## Decision

기존 3가지 전송 패턴을 범용 이벤트 3개로 추상화했다.

| 이벤트 (Client → Server) | 수신 이벤트 (Server → Client) | 전송 패턴 |
|--------------------------|-------------------------------|-----------|
| `send-to` | `eventType` 값으로 전달 | 특정 유저 1:1 전달 |
| `send-all` | `eventType` 값으로 전달 | 같은 방 전체 브로드캐스트 (본인 포함) |
| `send-others` | `eventType` 값으로 전달 | 같은 방 브로드캐스트 (본인 제외) |

서버는 `eventType` 필드의 값을 Socket.IO 이벤트명으로 사용하여 수신자에게 전달한다. 프론트가 `eventType`을 자유롭게 정의하면 백엔드 수정 없이 새로운 실시간 기능을 추가할 수 있다.

기존 전용 이벤트(`join`, `move`, `ready`, `z-index`, `offer`, `answer`, `ice-candidate`)는 그대로 유지한다. 상태 저장이 필요하거나 이미 안정적으로 사용 중인 이벤트를 굳이 범용으로 전환할 이유가 없다.

### 공통 페이로드

```json
{
  "roomCode": "615308",
  "senderId": "550e8400-e29b-41d4-a716-446655440000",
  "targetId": "a8b12e3f-aaaa-bbbb-cccc-123456789012",
  "eventType": "custom-event-name",
  "payload": { "key": "value" }
}
```

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `roomCode` | String | O | 방 코드 (6자리) |
| `senderId` | String | O | 발신자 UUID |
| `targetId` | String | `send-to`에서만 필수 | 수신자 UUID |
| `eventType` | String | O | 수신자에게 전달될 Socket.IO 이벤트명 |
| `payload` | Object | O | 임의 데이터 |

### 사용 예시

```js
// 특정 유저에게 전달
socket.emit("send-to", {
  roomCode: "615308",
  senderId: myUserId,
  targetId: targetUserId,
  eventType: "filter-changed",
  payload: { filter: "sepia" }
});

// 방 전체에게 브로드캐스트 (본인 포함)
socket.emit("send-all", {
  roomCode: "615308",
  senderId: myUserId,
  eventType: "timer-sync",
  payload: { remaining: 30 }
});

// 본인 제외 브로드캐스트
socket.emit("send-others", {
  roomCode: "615308",
  senderId: myUserId,
  eventType: "test-event",
    payload: {
        "something": "val",
        "else": [
            1,
            2,
            3,
            4
        ]
    }
});

// 수신
socket.on("custom-event", (data) => {
  console.log(data.senderId, data.payload.filter);
});
```

### 변경 파일

| 파일 | 변경 내용 |
|------|-----------|
| `signaling/dto/request/GenericEventRequest.java` | 신규 - roomCode, senderId, targetId, eventType, payload |
| `signaling/application/SignalingService.java` | `forwardGenericEvent()` 메서드 추가 |
| `signaling/handler/SignalingEventHandler.java` | `onSendTo()`, `onSendAll()`, `onSendOthers()` 핸들러 추가 |
| `SignalingEventHandlerTest.java` | 범용 이벤트 3종 테스트 추가 |

## Caution

- 범용 이벤트는 서버에서 상태를 저장하지 않는다. 상태 저장이 필요한 기능은 기존처럼 전용 이벤트를 만들어야 한다.
- `eventType`에 기존 예약된 이벤트명(`user-joined`, `move-updated` 등)을 사용하면 프론트에서 기존 리스너와 충돌할 수 있다. 프론트 측에서 네이밍 충돌을 방지해야 한다.
- `send-to`에서 `targetId`가 존재하지 않는 유저를 가리키면 서버 로그에 경고만 남고 무시된다 (기존 offer/answer 패턴과 동일).

## Test Plan

- `SignalingEventHandlerTest`에 3개 Nested 클래스 추가
  - `SendTo_이벤트`: 서비스의 `forwardGenericEvent()` 호출 검증
  - `SendAll_이벤트`: `broadcastToRoom`으로 `eventType`명 브로드캐스트 검증
  - `SendOthers_이벤트`: `broadcastToRoomExcept`로 발신자 제외 브로드캐스트 검증
