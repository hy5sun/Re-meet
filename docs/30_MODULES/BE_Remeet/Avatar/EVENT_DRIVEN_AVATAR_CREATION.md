# 이벤트 기반 아바타 생성 파이프라인

## Background / Context

아바타 생성은 단순한 CRUD가 아니라, **이미지 저장 + 썸네일 생성 + 음성 저장 + 설문 답변 저장 + 외부 AI API 호출(음성 클론)**이라는 복합적인 파이프라인이다. 특히 Minimax 음성 클론 API 호출은 약 9초가 소요되므로, HTTP 요청 내에서 동기적으로 처리하면 사용자 경험이 크게 저하된다.

이 문서는 **트랜잭션 안전성을 보장하면서 외부 API 호출을 비동기로 분리하는 이벤트 기반 아키텍처**를 설명한다.

## Decision

### 아바타 생성 전체 흐름

```
클라이언트                              서버
   │                                      │
   │ POST /api/v1/avatars                 │
   │ (image + voice + persona JSON)       │
   ├─────────────────────────────────────►│
   │                                      │
   │                              ┌───────▼──────────────────────┐
   │                              │  @Transactional               │
   │                              │                               │
   │                              │  1. 이미지 파일 검증 + 저장    │
   │                              │  2. 썸네일 자동 생성 (200px)   │
   │                              │  3. 음성 파일 저장 (선택)      │
   │                              │  4. Avatar 엔티티 DB 저장     │
   │                              │  5. 설문 답변 일괄 저장        │
   │                              │  6. AvatarCreatedEvent 발행   │
   │                              │                               │
   │                              └───────┬──────────────────────┘
   │                                      │ COMMIT 완료
   │◄─────────────────────────────────────┤ HTTP 201 Created
   │  { avatarId, name, imageUrl, ... }   │
   │                                      │
   │                              ┌───────▼──────────────────────┐
   │                              │  @TransactionalEventListener  │
   │                              │  (AFTER_COMMIT)               │
   │                              │                               │
   │                              │  VoiceService                 │
   │                              │  .processVoiceCloningAsync()  │
   │                              │                               │
   │                              │  ┌─────────────────────────┐  │
   │                              │  │ Minimax API (~9초)       │  │
   │                              │  │ 1. 파일 업로드           │  │
   │                              │  │ 2. 음성 클론             │  │
   │                              │  │ 3. 결과 저장             │  │
   │                              │  └─────────────────────────┘  │
   │                              └──────────────────────────────┘
```

### 이벤트 발행 (AvatarService)

```java
@Transactional
public AvatarDto createAvatar(UUID memberId, MultipartFile image,
    MultipartFile voice, CreateAvatarRequest request) {

    // 파일 검증
    fileValidationService.validate(image);
    if (voice != null && !voice.isEmpty()) {
        fileValidationService.validate(voice);
    }

    // 아바타 + 설문 저장 (동기, 트랜잭션 내)
    Avatar avatar = saveAvatar(memberId, image, voice, request.avatarInfo());
    surveyService.saveSurveyAnswer(memberId, avatar.getId(), request.answers());

    // 음성 파일이 있을 때만 이벤트 발행
    if (voice != null && !voice.isEmpty()) {
        eventPublisher.publishEvent(new AvatarCreatedEvent(avatar.getId()));
    }

    return AvatarDto.from(avatar, ...);
}
```

### 이벤트 수신 (AvatarEventListener)

```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
public void handleAvatarCreated(AvatarCreatedEvent event) {
    log.info("AvatarCreatedEvent 수신 - 음성 클로닝 시작 - avatarId: {}",
        event.avatarId());
    voiceService.processVoiceCloningAsync(event.avatarId());
}
```

### Multipart 요청 처리

하나의 HTTP 요청에서 **이미지 파일 + 음성 파일 + JSON 메타데이터**를 동시에 수신한다.

```java
@PostMapping()
public ResponseEntity<Response<AvatarDto>> createAvatar(
    @Login UUID memberId,
    @RequestPart(value = "voice", required = false) MultipartFile voice,
    @RequestPart("image") MultipartFile image,
    @Valid @RequestPart("persona") CreateAvatarRequest request) { ... }
```

- `@RequestPart("image")` — 필수 이미지 파일
- `@RequestPart(value = "voice", required = false)` — 선택 음성 파일
- `@Valid @RequestPart("persona")` — JSON을 record DTO로 자동 역직렬화 + Bean Validation

### 썸네일 자동 생성

아바타 이미지 저장 시 200px 너비의 JPEG 썸네일을 자동 생성한다.

```java
private Avatar saveAvatar(UUID memberId, MultipartFile image,
    MultipartFile voice, AvatarRequest request) {

    String imagePath = fileStorageService.store(image, AVATAR_IMAGE_DIR);

    String thumbnailPath = null;
    try {
        byte[] thumbBytes = thumbnailService.generateThumbnail(
            image, AVATAR_THUMB_MAX_WIDTH, THUMB_JPEG_QUALITY);
        if (thumbBytes != null) {
            String thumbFilename = UUID.randomUUID() + ".jpg";
            thumbnailPath = fileStorageService.store(
                thumbBytes, AVATAR_IMAGE_THUMB_DIR, thumbFilename, "image/jpeg");
        }
    } catch (Exception e) {
        log.warn("Avatar thumbnail generation failed: memberId={}", memberId, e);
        // 썸네일 실패는 아바타 생성을 중단하지 않음
    }
    // ...
}
```

- 썸네일 생성 실패 시 `warn` 로그만 남기고 계속 진행 (원본 이미지는 정상 저장)
- 목록 조회에서 썸네일 URL을 사용하여 네트워크 트래픽 절약

### Cascading Delete (연관 데이터 정리)

아바타 삭제 시 **5개 모듈에 걸친 관련 데이터를 순서대로 삭제**한다.

```java
@Transactional
public void deleteAvatarById(UUID memberId, UUID avatarId) {
    Avatar avatar = getValidatedAvatar(memberId, avatarId);

    // 1. Chat 모듈 — 채팅 메시지 삭제
    chatMessageRepository.deleteAllByAvatarId(avatarId);
    // 2. Chat 모듈 — 채팅 세션 삭제
    chatSessionRepository.deleteAllByAvatarId(avatarId);
    // 3. Video 모듈 — 영상 삭제
    videoRepository.deleteAllByAvatarId(avatarId);
    // 4. Voice 모듈 — 음성 데이터 삭제
    voiceRepository.deleteAllByAvatarId(avatarId);
    // 5. Avatar 모듈 — 설문 답변 삭제
    surveyService.deleteSurveyAnswer(memberId, avatarId);

    // 6. 파일 스토리지 정리 (이미지, 썸네일, 음성)
    deleteAvatarFiles(avatar);

    // 7. Avatar 엔티티 삭제
    avatarRepository.delete(avatar);
}
```

### 소유권 검증

모든 아바타 조회/삭제 시 `memberId` 일치 여부를 검증한다.

```java
private Avatar getValidatedAvatar(UUID memberId, UUID avatarId) {
    Avatar avatar = avatarRepository.findById(avatarId)
        .orElseThrow(() -> new BusinessException(AVATAR_NOT_FOUND));

    if (!avatar.getMemberId().equals(memberId)) {
        throw new BusinessException(AVATAR_ACCESS_FORBIDDEN);
    }
    return avatar;
}
```

## Why

### @TransactionalEventListener(AFTER_COMMIT)을 사용한 이유

| 방식 | 장점 | 단점 |
|------|------|------|
| **@TransactionalEventListener (AFTER_COMMIT)** | 트랜잭션 성공 후에만 실행, DB 일관성 보장 | 이벤트가 같은 스레드에서 실행될 수 있음 |
| @Async | 완전한 비동기, 응답 지연 없음 | 트랜잭션 커밋 전에 실행될 위험 |
| BackgroundTasks (FastAPI 방식) | 간단한 구현 | 같은 프로세스 리소스 사용 |

**AFTER_COMMIT**을 선택한 핵심 이유:
- 아바타 DB 저장이 **확실히 커밋된 후**에만 음성 클론을 시작한다.
- 만약 아바타 저장 트랜잭션이 롤백되면 음성 클론은 실행되지 않아, 고아 데이터가 생기지 않는다.
- `processVoiceCloningAsync()` 내부에서 추가적인 비동기 처리를 수행한다.

### AvatarCreatedEvent를 record로 정의한 이유

```java
public record AvatarCreatedEvent(UUID avatarId) {}
```

- 불변 객체로 이벤트 데이터의 안전성 보장
- `avatarId`만 전달하고, 리스너에서 필요한 데이터를 DB에서 조회 — 이벤트 payload 최소화
- 도메인 이벤트는 "무엇이 일어났는가"만 전달하고, "어떻게 처리할 것인가"는 리스너가 결정

### Multipart + JSON을 하나의 요청으로 처리한 이유

- 아바타 생성에 필요한 **이미지, 음성, 메타데이터(설문 답변 포함)**를 **한 번의 HTTP 요청**으로 전송
- 2-step 방식(파일 업로드 → 메타데이터 전송)보다 구현이 간결하고, 원자적 처리가 가능
- `CreateAvatarRequest`가 `avatarInfo` + `answers`를 중첩 record로 받아, 구조화된 JSON과 파일을 동시에 처리

## Caution

### 음성 클론 실패 시

- `AvatarCreatedEvent` 리스너에서 음성 클론이 실패해도 아바타 자체는 이미 생성되어 있다.
- 음성 클론 실패 로그 확인 후 수동 재시도 또는 별도 API로 재실행 필요.

### 파일 삭제 순서

- `deleteAvatarFiles()`는 DB 삭제 전에 호출되어, 스토리지 삭제 실패 시 DB에서는 아직 참조가 살아있다.
- 스토리지 삭제가 예외를 발생시켜도 트랜잭션이 롤백되어 데이터 정합성은 유지된다.

## 포트폴리오 어필 포인트

### 1. Spring Event 기반 비동기 파이프라인

> **트랜잭션 커밋 보장 + 외부 AI API 비동기 호출을 이벤트 시스템으로 분리**

- `@TransactionalEventListener(AFTER_COMMIT)`으로 DB 트랜잭션 성공 후에만 외부 API(Minimax 음성 클론, ~9초)를 호출하는 구조를 설계했습니다.
- 아바타 생성 HTTP 응답은 즉시 반환하면서, 음성 클론은 백그라운드에서 안전하게 실행됩니다.
- 아바타 모듈이 음성 모듈에 직접 의존하지 않고, 이벤트를 통해 느슨하게 결합(Loose Coupling)되어 모듈 간 독립성을 확보했습니다.

### 2. Multipart + JSON 복합 요청 처리

> **이미지 파일 + 음성 파일 + JSON 메타데이터(설문 답변 포함)를 한 번의 HTTP 요청으로 원자적 처리**

- `@RequestPart`로 바이너리 파일과 JSON DTO를 동시에 수신하고, Bean Validation(`@Valid`)까지 적용하는 복합 요청 처리를 구현했습니다.
- 파일 검증(타입, 크기) → 파일 저장 → 썸네일 생성 → DB 저장 → 이벤트 발행까지 하나의 트랜잭션으로 보장합니다.

### 3. Cascading Delete를 통한 크로스 모듈 데이터 정합성

> **아바타 삭제 시 5개 모듈(Chat, Video, Voice, Survey, Storage)의 관련 데이터를 단일 트랜잭션으로 정리**

- 아바타에 종속된 채팅 메시지, 세션, 영상, 음성, 설문 답변, 파일 스토리지를 순서대로 삭제하여 고아 데이터가 남지 않게 처리합니다.
- JPA `@OnDelete(CASCADE)`가 아닌 명시적 삭제로, 삭제 순서와 범위를 코드에서 명확하게 제어합니다.

### 4. DIP 기반 Repository 계층 설계

> **Infrastructure 계층을 Interface → Impl → JPA/QueryDSL로 분리하여 테스트 용이성과 교체 가능성 확보**

- `AvatarRepository`(인터페이스) → `AvatarRepositoryImpl`(구현체) → `AvatarJpaRepository`(Spring Data JPA) 3계층 구조
- `SurveyRepository`는 JPA + QueryDSL 5개 Repository를 하나의 인터페이스로 퍼사드 패턴 적용
- Service 레이어는 인터페이스에만 의존하여, 테스트 시 Mock 교체가 용이합니다.
