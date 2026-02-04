# 방 세션 정보 조회 (실시간)

Endpoint URI: /rooms/{roomCode}/session
Method: GET


# **방 세션 API**

---

## **1. 방 세션 정보 조회**

Redis에 저장된 실시간 방 세션 정보를 조회합니다. 참가자의 좌표, 크기, 준비 상태 등 실시간 정보를 반환합니다.

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/api/v1/rooms/{roomCode}/session` |
| **Method** | `GET` |

### **요청 예시**

### **경로 매개변수 (@PathVariable)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| roomCode | String | 필수 | 방 코드 (6자리) |

### **응답 예시**

```json
{
  "status": 200,
  "message": "방 세션 정보를 조회했습니다.",
  "data": {
    "hostId": "550e8400-e29b-41d4-a716-446655440001",
    "currentStage": "booth",
    "participants": [
      {
        "userId": "550e8400-e29b-41d4-a716-446655440001",
        "nickname": "홍길동",
        "host": true,
        "ready": true,
        "connected": true,
        "x": 100.0,
        "y": 200.0,
        "width": 320.0,
        "height": 180.0
      },
      {
        "userId": "550e8400-e29b-41d4-a716-446655440002",
        "nickname": "김철수",
        "host": false,
        "ready": false,
        "connected": true,
        "x": 300.0,
        "y": 150.0,
        "width": 280.0,
        "height": 160.0
      }
    ],
    "layers": [
      {
        "userId": "550e8400-e29b-41d4-a716-446655440001",
        "type": "user",
        "nickname": "홍길동",
        "zIndex": 0
      },
      {
        "userId": "550e8400-e29b-41d4-a716-446655440002",
        "type": "user",
        "nickname": "김철수",
        "zIndex": 1
      }
    ]
  }
}
```

### **동작 방식**

- Redis에 저장된 실시간 세션 정보를 조회합니다
- DB의 참가자 목록과 Redis의 실시간 상태를 병합하여 반환합니다
- WebSocket `join` ACK 응답과 동일한 형태의 데이터를 반환합니다
- 폴링 방식으로 n초마다 호출하여 실시간 정보를 동기화할 수 있습니다

### **예외 상황 예시**

방이 존재하지 않을 때 (404)

```json
{
  "status": 404,
  "message": "존재하지 않는 방입니다.",
  "errors": []
}
```

---

## **응답 필드 설명**

### **RoomSessionResponse**

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| hostId | String | 방장 UUID |
| currentStage | String | 현재 방 진행 단계 (null 가능) |
| participants | ParticipantInfo[] | 참가자 목록 |
| layers | LayerInfo[] | 레이어 순서 (빈 배열 가능) |

### **ParticipantInfo**

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| userId | String | 참가자 UUID |
| nickname | String | 참가자 닉네임 |
| host | Boolean | 방장 여부 |
| ready | Boolean | 준비 상태 |
| connected | Boolean | 현재 연결 상태 |
| x | Double | X 좌표 (기본값: 0.0) |
| y | Double | Y 좌표 (기본값: 0.0) |
| width | Double | 너비 (기본값: 1.0) |
| height | Double | 높이 (기본값: 1.0) |

### **LayerInfo**

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| userId | String | 사용자 UUID |
| type | String | 레이어 타입 ("user", "bg", "ai") |
| nickname | String | 닉네임 |
| zIndex | Integer | z-index (0 = 맨 위) |

---

## **currentStage 값**

| stage | 설명 |
|-------|------|
| `waiting-room` | 대기실 (기본값) |
| `select-avatar` | 아바타 선택 |
| `select-bg` | 배경 선택 |
| `waiting-booth` | 부스 대기 |
| `booth` | 부스 촬영 |
| `decorate` | 꾸미기 |
| `result` | 결과 |

---

## **WebSocket join ACK와의 비교**

| 항목 | WebSocket join ACK | GET /session API |
|------|-------------------|------------------|
| 호출 시점 | 방 입장 시 1회 | 언제든 반복 호출 가능 |
| 인증 | WebSocket 연결 필요 | 인증 불필요 |
| 용도 | 초기 상태 동기화 | 폴링 기반 상태 확인 |
| 데이터 형식 | 동일 | 동일 |

---

## **사용 예시**

```javascript
// 3초마다 세션 정보 폴링
setInterval(async () => {
  const response = await fetch(`/api/v1/rooms/${roomCode}/session`);
  const { data } = await response.json();

  // 참가자 상태 업데이트
  data.participants.forEach(p => {
    updateParticipant(p.userId, {
      x: p.x,
      y: p.y,
      width: p.width,
      height: p.height,
      ready: p.ready
    });
  });

  // 레이어 순서 업데이트
  if (data.layers && data.layers.length > 0) {
    data.layers.forEach(layer => {
      setLayerZIndex(layer.userId, layer.zIndex);
    });
  }
}, 3000);
```

---
