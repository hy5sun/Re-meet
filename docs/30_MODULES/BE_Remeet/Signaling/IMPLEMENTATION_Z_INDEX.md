# Z-Index 레이어 순서 동기화 구현

## Background / Context

WebRTC 멀티유저 포토부스에서 참가자들의 영상이 레이어로 겹쳐 표시된다. 프론트엔드에서 드래그 앤 드롭으로 레이어 순서(누가 앞에 올지)를 변경할 수 있어야 하며, 변경된 순서는 같은 방의 다른 참가자에게 실시간으로 동기화되어야 한다.

프론트엔드 측에서 `LAYER_SYNC_SPEC.md`를 제안했으나, 기존 시그널링 규격과 불일치하는 부분이 있어 간소화하여 구현했다.

### 프론트 제안 대비 변경 사항

| 항목 | 프론트 제안 | 최종 결정 | 사유 |
|------|------------|-----------|------|
| 이벤트 패턴 | payload 내 `type` 필드로 구분 | Socket.IO 이벤트명으로 구분 (`z-index` / `z-index-updated`) | 기존 `move`/`ready` 패턴과 통일 |
| 방 식별자 | `roomId` ("room-123") | `roomCode` (6자리 숫자) | 기존 시그널링 규격과 통일 |
| timestamp | 충돌 해결용 필수 필드 | 제외 | 2~5명 규모에서 과잉, 서버는 마지막 수신값을 그대로 반영 |
| USER_JOINED / USER_LEFT | 별도 레이어 이벤트 | 제외 | 기존 `join` / `user-joined` 이벤트로 충분, 후순위 |
| insertPosition | 입장 시 삽입 위치 | 제외 | 전체 배열 전송으로 불필요 |
| LayerInfo.name | 표시용 이름 | `nickname`으로 변경 | 기존 join 이벤트의 필드명과 통일 |
| LayerInfo.id | 별도 레이어 ID ("user-abc") | 제외, `userId`가 레이어 식별자 역할 | UUID를 그대로 사용하여 중복 제거 |
| 에러 응답 체계 | 400/403/404 | ACK true/false | 기존 시그널링 패턴과 동일 |

## Decision

기존 `move` / `move-updated` 이벤트와 동일한 패턴으로 구현했다.

- 이벤트명: `z-index` (Client -> Server), `z-index-updated` (Server -> Client 브로드캐스트, 발신자 제외)
- 서버는 레이어 순서를 인메모리(`RoomSessionManager.roomLayerOrders`)에 저장
- DB 저장 없음 (기존 move/ready와 동일하게 인메모리만)

### 변경 파일

| 파일 | 변경 내용 |
|------|-----------|
| `signaling/dto/LayerInfo.java` | 신규 - userId, type, nickname, zIndex |
| `signaling/dto/request/ZIndexUpdateRequest.java` | 신규 - roomCode, userId, List\<LayerInfo\> |
| `signaling/application/RoomSessionManager.java` | roomLayerOrders 맵 및 updateLayerOrder() 추가 |
| `signaling/application/SignalingService.java` | updateLayerOrder() 추가 |
| `signaling/handler/SignalingEventHandler.java` | onZIndex() 핸들러 추가 |

### 이벤트 스펙

**Client -> Server: `z-index`**

```json
{
  "roomCode": "615308",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "layers": [
    { "userId": "550e8400-e29b-41d4-a716-446655440000", "type": "user", "nickname": "홍길동", "zIndex": 0 },
    { "userId": "a8b12e3f-aaaa-bbbb-cccc-123456789012", "type": "user", "nickname": "김철수", "zIndex": 1 }
  ]
}
```

**Server -> Client (브로드캐스트, 발신자 제외): `z-index-updated`**

동일한 구조를 같은 방 참가자에게 전달.

## Caution

- `LayerInfo`의 `type` 필드는 현재 `"user"`, `"bg"`, `"ai"` 값을 허용하지만, 서버 측 검증은 없다. 프론트와 합의된 값만 사용해야 한다.
- 레이어 순서는 인메모리 저장이므로 서버 재시작 시 소실된다. 방이 유지되는 동안에만 유효하며, 이는 기존 move/ready 상태와 동일한 정책이다.
- 프론트 제안의 `USER_JOINED`/`USER_LEFT` 연동은 미구현 상태. 추후 필요 시 join 이벤트에서 레이어 자동 추가/제거 로직을 붙여야 한다.
