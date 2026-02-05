# Video 생성 모듈 가이드

## Background / Context

Remeet 서비스에서는 사용자가 생성한 아바타를 기반으로 AI 영상을 생성합니다. 영상 생성은 외부 FastAPI 서버에서 처리되며, 생성 완료까지 상당한 시간이 소요될 수 있습니다.

이러한 특성으로 인해 다음과 같은 요구사항이 발생합니다:
- **비동기 처리**: 영상 생성 요청 후 즉시 응답하고, 완료 시 별도로 알림
- **실시간 상태 전달**: 클라이언트가 영상 생성 완료를 실시간으로 인지
- **콜백 수신**: FastAPI 서버가 영상 생성 완료 시 Spring 서버로 콜백

## Architecture Overview

```
┌─────────────┐     1. 영상 생성 요청      ┌─────────────┐
│   Client    │ ──────────────────────────>│   Spring    │
│  (Frontend) │     (POST /videos/generate)│   Server    │
└─────────────┘                            └──────┬──────┘
       │                                          │
       │ 2. 즉시 202 Accepted                     │ 3. FastAPI 호출
       │    (videoId 반환)                        │    (비동기)
       │                                          ▼
       │                                   ┌─────────────┐
       │ 4. WebSocket 연결                 │   FastAPI   │
       │    (ws://host/ws/videos/{id})     │   Server    │
       │                                   └──────┬──────┘
       │                                          │
       │                                          │ 5. 영상 생성 완료
       │                                          │    콜백 호출
       │                                          ▼
       │                                   ┌─────────────┐
       │<──────────────────────────────────│   Spring    │
       │ 6. WebSocket 푸시                 │   Server    │
       │    (status: COMPLETED)            └─────────────┘
```

## 핵심 컴포넌트

### 1. VideoService
영상 생성의 핵심 비즈니스 로직을 담당합니다.

| 메서드 | 설명 |
|--------|------|
| `generateVideo(memberId, avatarId)` | 프롬프트 생성 → FastAPI 호출 → Video 엔티티 저장 |
| `completeVideo(videoId, request)` | FastAPI 완료 콜백 처리 → DB 업데이트 → WebSocket 푸시 |
| `failVideo(videoId)` | FastAPI 실패 콜백 처리 |
| `getAvatarVideoStatus(memberId, videoId)` | 영상 상태 조회 |
| `getAllAvatarVideosByAvatarId(...)` | 아바타별 영상 목록 조회 (FAILED 제외) |

### 2. VideoPromptBuilder
설문 답변을 기반으로 Veo3 프롬프트를 생성합니다.

- DB에서 Pose 정보를 조회하여 프롬프트 구성
- PERSONALITY 카테고리 기반 설문 답변 처리
- IDLE/ACTION 두 가지 타입의 프롬프트 생성

### 3. VideoWebSocketHandler
영상 생성 완료를 클라이언트에 실시간 전달합니다.

```java
// 연결 관리
private final Map<UUID, WebSocketSession> sessions = new ConcurrentHashMap<>();

// 메시지 푸시
public void push(UUID videoId, VideoWebSocketMessage message) { ... }
```

### 4. VideoController
REST API 엔드포인트를 제공합니다.

| 엔드포인트 | 설명 |
|------------|------|
| `POST /api/v1/videos/generate` | 영상 생성 요청 (202 반환) |
| `POST /api/v1/videos/{videoId}/complete` | FastAPI 완료 콜백 |
| `POST /api/v1/videos/{videoId}/fail` | FastAPI 실패 콜백 |
| `GET /api/v1/videos/{videoId}/status` | 영상 상태 조회 |
| `GET /api/v1/avatars/{avatarId}/videos` | 아바타별 영상 목록 |

## Video 엔티티

```java
@Entity
@Table(name = "videos")
public class Video extends BaseTimeEntity {
    private UUID id;
    private UUID avatarId;
    private VideoStatus status;      // PROCESSING, COMPLETED, FAILED
    private String prompt;           // 생성된 프롬프트
    private String idlePosePath;     // IDLE 영상 GCP 경로
    private String actionPosePath;   // ACTION 영상 GCP 경로
}
```

## WebSocket 상세

### 연결 경로
```
ws://host/ws/videos/{videoId}
```

### 메시지 포맷 (VideoWebSocketMessage)
```json
{
  "status": "COMPLETED",
  "idlePoseUrl": "https://storage.googleapis.com/.../idle.mp4",
  "actionPoseUrl": "https://storage.googleapis.com/.../action.mp4"
}
```

### 동작 흐름

1. **연결 시**: `afterConnectionEstablished()`
   - videoId 추출 후 세션 저장
   - 이미 COMPLETED/FAILED인 경우 즉시 푸시 (엣지 케이스 처리)

2. **영상 완료 시**: `push()`
   - VideoService에서 콜백 처리 후 호출
   - 해당 videoId의 세션에 메시지 전송

3. **연결 종료 시**: `afterConnectionClosed()`
   - 세션 맵에서 제거

### WebSocket 테스트 방법

**wscat 사용:**
```bash
npm install -g wscat
wscat -c ws://localhost:8080/ws/videos/{videoId}
```

**Postman:**
- WebSocket 탭에서 `ws://localhost:8080/ws/videos/{videoId}` 연결

**브라우저 콘솔:**
```javascript
const ws = new WebSocket('ws://localhost:8080/ws/videos/{videoId}');
ws.onopen = () => console.log('Connected');
ws.onmessage = (e) => console.log('Message:', JSON.parse(e.data));
ws.onclose = () => console.log('Disconnected');
```

## Room 연동

Room 생성 시 영상 생성이 함께 트리거됩니다.

```java
// RoomService.createRoom()
public RoomResponse createRoom(UUID hostId, CreateRoomRequest request) {
    // 1. 영상 생성 요청
    VideoGenerateResponse videoResponse = videoService.generateVideo(hostId, request.avatarId());

    // 2. 방 생성 (videoId 포함)
    Room room = Room.builder()
        .videoId(videoResponse.videoId())
        // ...
        .build();

    return RoomResponse.from(room, participants, videoResponse.status());
}
```

### RoomResponse 필드
```java
public record RoomResponse(
    UUID id,
    String roomCode,
    UUID hostId,
    UUID videoId,              // 생성된 영상 ID
    UUID backgroundPreviewId,
    RoomStatus roomStatus,     // 방 상태
    VideoStatus videoStatus,   // 영상 생성 상태
    Integer totalCuts,
    LocalDateTime createdAt,
    List<ParticipantInfo> participants
) { }
```

## 사용 흐름 (클라이언트 관점)

```
1. POST /api/v1/rooms (방 생성)
   └─ Response: { roomCode, videoId, videoStatus: "PROCESSING" }

2. WebSocket 연결: ws://host/ws/videos/{videoId}
   └─ 연결 유지하며 메시지 대기

3. (영상 생성 완료 시) WebSocket 메시지 수신
   └─ { status: "COMPLETED", idlePoseUrl: "...", actionPoseUrl: "..." }

4. 영상 URL로 플레이어 재생
```

## Caution

- **WebSocket 연결 타이밍**: 클라이언트는 `videoId`를 받은 즉시 WebSocket에 연결해야 합니다. 연결 전에 영상이 완료되면 알림을 받지 못할 수 있습니다.
  - 단, 연결 시점에 이미 완료된 경우 즉시 푸시하는 로직이 있어 대부분 커버됩니다.
- **세션 관리**: `ConcurrentHashMap`을 사용하여 멀티스레드 환경에서 안전하게 세션을 관리합니다.
- **FAILED 상태 필터링**: 영상 목록 조회 시 `status = FAILED`인 영상은 제외됩니다.

## Test Plan

### 단위 테스트
- `VideoService`: 영상 생성/완료/실패 로직 검증
- `VideoPromptBuilder`: 프롬프트 생성 로직 검증
- `VideoWebSocketHandler`: 세션 관리 및 푸시 로직 검증

### 통합 테스트
1. `POST /api/v1/videos/generate` 호출 → 202 응답 확인
2. WebSocket 연결 → 세션 저장 확인
3. `POST /api/v1/videos/{id}/complete` 콜백 → WebSocket 메시지 수신 확인
4. `GET /api/v1/videos/{id}/status` → COMPLETED 상태 확인

### WebSocket 테스트 시나리오
1. 정상 연결 → 세션 저장 확인
2. 잘못된 videoId로 연결 → 연결 거부 확인
3. 이미 완료된 videoId로 연결 → 즉시 메시지 수신 확인
4. 연결 중 영상 완료 → 메시지 수신 확인
5. 연결 종료 → 세션 제거 확인
