# Room WebSocket Join/Disconnect 개선 구현 계획

## 배경
프론트엔드 팀과의 회의 결과(`ask.md`)를 기반으로 WebSocket join/disconnect 흐름을 개선합니다.

## 합의된 결정사항
- 재입장: 기존 소켓 끊고 재연결 처리
- disconnect 이벤트: 다른 참가자에게 자동 전파
- join 응답: 기존 ACK 방식 유지 (payload에 상세 정보 포함)
- 인원 제한: 3명
- IN_BOOTH 상태 추가 예정

---

## Phase 1: 도메인 기반 수정

### 1-1. `RoomStatus.java`에 IN_BOOTH 추가
```java
WAITING, IN_BOOTH, SHOOTING, FINISHED, FAILED
```

### 1-2. `RoomParticipant.java`에 상태 변경 메서드 추가
```java
public void connect() { this.connected = true; }
public void disconnect() { this.connected = false; }
```

### 1-3. `SessionInfo.java`에 nickname 필드 추가
- 생성자에 `nickname` 파라미터 추가 (disconnect 시 broadcast에 필요)

---

## Phase 2: 새 DTO/도메인 클래스 생성

### 2-1. `JoinResult.java` (signaling/domain)
- `Status` enum: `SUCCESS, RECONNECTED, ROOM_NOT_FOUND, ROOM_FULL, INVALID_ROOM_STATUS`
- 필드: `status`, `message`, `participants`

### 2-2. `DisconnectInfo.java` (signaling/domain)
- 필드: `roomCode`, `userId`, `nickname`

### 2-3. `JoinAckResponse.java` (signaling/dto/response)
- 필드: `success`, `reason`, `message`, `participants`
- 내부 `ParticipantDto`: `userId`, `nickname`, `isHost`, `ready`, `connected`

### 2-4. 이벤트 DTO (signaling/dto/response)
- `UserJoinedEvent` — `userId`, `nickname`
- `UserDisconnectedEvent` — `userId`, `nickname`, `reason`
- `UserReconnectedEvent` — `userId`, `nickname`

---

## Phase 3: Repository 계층

- `RoomParticipantJpaRepository`: `long countByRoomId(UUID roomId)`
- `RoomParticipantRepository` (interface): 동일
- `RoomParticipantRepositoryImpl`: 구현

---

## Phase 4: Service 계층

### 4-1. `RoomService.java`
- `findRoomByCode(String)` → `Optional<Room>` (예외 안 던짐)
- `countParticipants(UUID roomId)` → `long`
- `getParticipantsForRoom(String roomCode)` → `List<RoomParticipant>`
- `updateParticipantConnection` 수정 → `connect()`/`disconnect()` 호출

### 4-2. `RoomSessionManager.java`
- `addSession`에 `nickname` 추가
- `removeSession` → `DisconnectInfo` 반환
- `getExistingSession(roomCode, userId)` 추가
- `removeSessionToRoomMapping(sessionId)` 추가

### 4-3. `SignalingService.java`
- `joinRoom` → `JoinResult` 반환:
  1. 방 존재 확인 → ROOM_NOT_FOUND
  2. 방 상태 WAITING 확인 → INVALID_ROOM_STATUS
  3. 재연결 감지 → 기존 소켓 끊기 → RECONNECTED
  4. 인원 3명 제한 → ROOM_FULL
  5. 정상 join → SUCCESS
- `handleDisconnect(sessionId)` 추가
- `buildParticipantList` 헬퍼
- per-room lock (동시 join 방지)

---

## Phase 5: Handler 계층

### `SignalingEventHandler.java`

#### onJoin 재작성
```
JoinResult 분기:
- SUCCESS → ACK(success+participants) + broadcastExcept("user-joined")
- RECONNECTED → ACK(success+participants) + broadcastExcept("user-reconnected")
- ROOM_NOT_FOUND → ACK(error)
- ROOM_FULL → ACK(error)
- INVALID_ROOM_STATUS → ACK(error)
```

#### onDisconnect 재작성
```
DisconnectInfo = handleDisconnect(sessionId)
→ broadcastToRoom("user-disconnected", {userId, nickname, reason})
```

#### sendAck 오버로드
- `sendAck(AckRequest, Object)` 추가

---

## 재연결 흐름

```
1. 유저A 접속 중 (sessionId="old")
2. 유저A 재접속 (sessionId="new"), 같은 userId로 join
3. removeSessionToRoomMapping("old") → old @OnDisconnect 시 broadcast 방지
4. oldClient.disconnect()
5. addSession으로 새 세션 등록
6. ACK(success) + broadcast("user-reconnected")
```

---

## 수정 파일 요약

| 파일 | 작업 |
|------|------|
| `room/domain/value/RoomStatus.java` | IN_BOOTH 추가 |
| `room/domain/RoomParticipant.java` | connect()/disconnect() 추가 |
| `signaling/domain/SessionInfo.java` | nickname 필드 추가 |
| `signaling/domain/JoinResult.java` | **NEW** |
| `signaling/domain/DisconnectInfo.java` | **NEW** |
| `signaling/dto/response/JoinAckResponse.java` | **NEW** |
| `signaling/dto/response/UserJoinedEvent.java` | **NEW** |
| `signaling/dto/response/UserDisconnectedEvent.java` | **NEW** |
| `signaling/dto/response/UserReconnectedEvent.java` | **NEW** |
| `room/infrastructure/RoomParticipantJpaRepository.java` | countByRoomId 추가 |
| `room/infrastructure/RoomParticipantRepository.java` | countByRoomId 추가 |
| `room/infrastructure/RoomParticipantRepositoryImpl.java` | countByRoomId 구현 |
| `room/application/RoomService.java` | 메서드 추가 + 수정 |
| `signaling/application/RoomSessionManager.java` | 시그니처 변경 + 메서드 추가 |
| `signaling/application/SignalingService.java` | joinRoom 재작성 + handleDisconnect |
| `signaling/handler/SignalingEventHandler.java` | onJoin/onDisconnect 재작성 |

**총: 6개 신규, 10개 수정**

---

## 참고
- `CreateRoomRequest`에 `hostId` 필드 없음 (현재 `UUID.randomUUID()` 사용, 인증 구현 시 수정 필요)
