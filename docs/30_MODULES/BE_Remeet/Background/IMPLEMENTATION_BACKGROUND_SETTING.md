# 방 배경 설정 백엔드 구현

## Background / Context

Remeet 포토부스에서 촬영 전 방의 배경을 설정하는 기능이 필요하다. 배경 유형은 두 가지다:

1. **단색 (COLOR)**: 방장이 색상 코드(hex)를 지정
2. **이미지 업로드 (UPLOAD)**: 방장이 직접 이미지 파일을 업로드

### 요구사항 변경 이력

초기에는 AI 프롬프트(PROMPT) 타입도 포함하고, 여러 사용자가 배경을 고르는 동시성 처리를 고려했으나 다음과 같이 변경되었다:

- **AI 프롬프트 배경 생성 취소**: 프론트엔드 구현 과정에서 해당 기능이 제거됨. `BackgroundPrompt`, `BackgroundGenerationService`, `AsyncConfig`, `BackgroundStatus` 등 관련 코드 전체 삭제.
- **방장 단독 설정으로 변경**: 배경 설정 권한이 방장에게만 있으므로 동시성 문제가 사라짐. 복잡한 확정 로직 불필요.
- **배경 변경 전파 방식 결정**: 방장이 배경을 설정한 후, 기존 Socket.IO `send-others` 이벤트를 통해 다른 참여자에게 알림. 서버 측 추가 코드 불필요.

### 기존 구조의 한계

- `BackgroundPreview` 엔티티에 불필요한 `status`, `previewUrl` 필드가 존재했다
- `BackgroundUpload.imageUrl` 필드명이 스토리지 가이드의 `fileKey` 컨벤션과 불일치했다
- Repository가 JpaRepository를 직접 사용하여 4-file 패턴을 따르지 않았다
- API 경로가 `roomId`(UUID)를 사용했으나 프론트에서는 `roomCode`로 방을 식별한다

## Decision

### 엔티티 간소화

- `BackgroundPreview`: `status`, `previewUrl` 필드 제거. `backgroundType`과 `roomId`만 유지.
- `BackgroundUpload`: `imageUrl` → `imageKey`로 리네이밍 (스토리지 가이드 준수)
- `BackgroundStatus` enum 삭제 (비동기 생성 없음)
- `BackgroundType` enum에서 `PROMPT` 제거

### Repository 4-file 패턴 적용

코딩 표준의 DIP 패턴을 준수하여 Repository를 분리했다:

- `BackgroundPreviewRepository` (Interface) → `BackgroundPreviewRepositoryImpl` (Class) → `BackgroundPreviewJpaRepository` (JPA)
- `BackgroundColorRepository` (Interface) → `BackgroundColorRepositoryImpl` (Class) → `BackgroundColorJpaRepository` (JPA)
- `BackgroundUploadRepository` (Interface) → `BackgroundUploadRepositoryImpl` (Class) → `BackgroundUploadJpaRepository` (JPA)

### API 경로 변경

`roomId` (UUID) → `roomCode` (String, 6자리 코드)로 변경. 프론트에서 방 코드로 식별하므로 API 명세와 일관성을 맞췄다.

### 배경 변경 전파 (Option 2 채택)

서버에서 Socket.IO 이벤트를 보내는 방식(Option 1) 대신, **클라이언트가 기존 `send-others` 이벤트를 활용하는 방식(Option 2)** 을 채택했다.

프론트엔드 흐름:
```
방장: POST /backgrounds/color (또는 /upload)
      → 201 응답 수신
      → emit("send-others", { roomCode, eventType: "background-updated", payload: {...} })

다른 참여자: "background-updated" 수신
             → GET /backgrounds/latest 호출
             → UI 갱신
```

### 변경/신규 파일

**신규 파일 (8개)**

| 패키지 | 파일 | 용도 |
|--------|------|------|
| `background/infrastructure` | `BackgroundPreviewRepository.java` | 프리뷰 Repository 인터페이스 |
| `background/infrastructure` | `BackgroundPreviewRepositoryImpl.java` | 프리뷰 Repository 구현체 |
| `background/infrastructure` | `BackgroundColorRepository.java` | 색상 Repository 인터페이스 |
| `background/infrastructure` | `BackgroundColorRepositoryImpl.java` | 색상 Repository 구현체 |
| `background/infrastructure` | `BackgroundUploadRepository.java` | 업로드 Repository 인터페이스 |
| `background/infrastructure` | `BackgroundUploadRepositoryImpl.java` | 업로드 Repository 구현체 |
| `background/presentation` | `BackgroundControllerDocs.java` | Swagger 문서 인터페이스 |
| `background/dto/response` | `BackgroundUploadDetail.java` | 업로드 상세 (from 팩토리 추가) |

**수정 파일 (5개)**

| 파일 | 변경 내용 |
|------|----------|
| `BackgroundPreview.java` | `status`, `previewUrl` 필드 및 메서드 제거 |
| `BackgroundUpload.java` | `imageUrl` → `imageKey` 리네이밍 |
| `BackgroundType.java` | `PROMPT` 제거 |
| `BackgroundService.java` | `roomCode` 기반으로 변경, prompt 관련 코드 삭제, Repository 인터페이스 사용 |
| `BackgroundController.java` | `roomCode` 경로 변수, Docs 인터페이스 구현, prompt 엔드포인트 삭제 |

**삭제 파일 (6개)**

| 파일 | 사유 |
|------|------|
| `BackgroundPrompt.java` | PROMPT 기능 취소 |
| `BackgroundPromptJpaRepository.java` | PROMPT 기능 취소 |
| `BackgroundPromptRequest.java` | PROMPT 기능 취소 |
| `BackgroundPromptDetail.java` | PROMPT 기능 취소 |
| `BackgroundGenerationService.java` | 비동기 AI 생성 취소 |
| `AsyncConfig.java` | `@EnableAsync` 더 이상 불필요 |
| `BackgroundStatus.java` | 비동기 상태 추적 불필요 |

### API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/v1/rooms/{roomCode}/backgrounds/color` | 단색 배경 설정 |
| POST | `/api/v1/rooms/{roomCode}/backgrounds/upload` | 이미지 업로드 배경 |
| GET | `/api/v1/rooms/{roomCode}/backgrounds` | 방의 배경 목록 조회 |
| GET | `/api/v1/rooms/{roomCode}/backgrounds/latest` | 현재 확정 배경 조회 |

## Why

### PROMPT 기능 삭제 vs 유지

프론트엔드에서 해당 기능을 사용하지 않기로 결정했으므로, 미구현 상태의 TODO 코드를 유지하면 오히려 혼란을 야기한다. 깔끔하게 삭제하고 필요 시 재구현하는 것이 낫다.

### roomCode vs roomId

프론트엔드는 방 입장 시 `roomCode`(6자리)를 사용한다. API에서도 `roomCode`를 사용하면 프론트가 별도로 roomId를 관리할 필요가 없다. 내부적으로 `RoomService.getRoomByCode()`로 변환한다.

### 서버 이벤트 vs 클라이언트 이벤트 (배경 전파)

서버에서 Socket.IO 이벤트를 보내면 BackgroundService와 시그널링 모듈 간 결합이 생긴다. 클라이언트가 기존 `send-others` 메커니즘을 활용하면 백엔드 변경 없이 모듈 독립성을 유지할 수 있다. 방장만 배경을 설정하므로 신뢰성 문제도 무시할 수 있는 수준이다.

### imageUrl → imageKey

스토리지 가이드(`HOW_TO_USE_STORAGE_MODULE.md`)에서 DB에는 URL이 아닌 fileKey(상대 경로)를 저장하도록 권장한다. 필드명이 실제 저장 값의 성격을 정확히 반영하도록 변경했다.

## Caution

- 배경 설정 API는 현재 인증 없이 접근 가능하다 (`/api/v1/rooms/**` permitAll). `@Login` 구현 후 방장 권한 검증 로직을 추가해야 한다.
- 파일 업로드 크기 제한은 20MB이며, `FileValidationService`에서 이중 검증한다.
- 허용 파일 타입: jpg, jpeg, png, webp (확장자 + Content-Type 모두 검증)
- `RoomService.getRoomByCode()` 호출로 방 존재 여부를 검증하며, 존재하지 않으면 `ROOM_NOT_FOUND` 예외가 발생한다.

## Test Plan

1. `./gradlew build`로 컴파일 + Spotless 포맷팅 확인 (완료)
2. Swagger UI(`/swagger-ui/index.html`)에서 4개 배경 API 노출 확인
3. `POST /api/v1/rooms/{roomCode}/backgrounds/color` 호출 후 `Room.backgroundPreviewId` 갱신 확인
4. `POST /api/v1/rooms/{roomCode}/backgrounds/upload`로 이미지 업로드 후 파일 저장 확인
5. `GET /api/v1/rooms/{roomCode}/backgrounds/latest` 호출하여 최신 배경 응답 확인
6. `GET /api/v1/rooms/{roomCode}/backgrounds` 호출하여 배경 목록 조회 확인
7. 20MB 초과 파일 업로드 시 `FILE_SIZE_EXCEEDED` 에러 응답 확인
8. 허용되지 않은 파일 타입 업로드 시 `INVALID_FILE_TYPE` 에러 응답 확인
