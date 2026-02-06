# 아바타 생성 시 음성 클론 자동 생성 구현

## Background / Context

Remeet 프로젝트에서 아바타 생성 시 사용자가 업로드한 음성 파일을 기반으로 AI 음성 클론을 자동 생성해야 합니다. 생성된 음성은 3가지 타입(GREETING, GETTING_READY, ENDING)으로 구분되며, 설문 응답에 따라 존댓말/반말 스타일이 결정됩니다.

### 해결하려는 문제

- 아바타 생성 API 호출 시 음성 클론이 비동기로 자동 생성되어야 함
- Minimax API 호출이 9~10초 소요되므로 사용자 응답을 블로킹하면 안 됨
- 트랜잭션 커밋 전에 비동기 작업이 시작되면 Avatar를 찾을 수 없는 문제 발생
- 설문 응답(LANGUAGE_STYLE)에 따라 음성 대사의 존댓말/반말 스타일 결정
- 클라이언트에는 상대 경로가 아닌 Full URL 반환 필요

### 기존 구조

- VoiceService에 레이턴시 테스트용 메서드만 존재
- Avatar 생성과 음성 클론이 연동되지 않음
- VoiceType에 단일 텍스트만 존재

## Decision

### 구현 방식

1. **이벤트 기반 비동기 처리**
   - `AvatarCreatedEvent` 도메인 이벤트 생성
   - `@TransactionalEventListener(phase = AFTER_COMMIT)` 사용
   - 트랜잭션 커밋 후 비동기 음성 클론 시작

2. **VoiceType 존댓말/반말 지원**
   - `informalText` (반말)와 `formalText` (존댓말) 분리
   - `getText(boolean isFormal)` 메서드로 스타일 선택

3. **설문 기반 언어 스타일 결정**
   - LANGUAGE_STYLE 카테고리 설문 응답 조회
   - "존댓말" 포함 여부로 formal/informal 결정

4. **Full URL 응답**
   - `FileStorageService.getFullUrl()` 메서드 사용
   - DB에는 상대 경로 저장, 응답에는 Full URL 반환

### 처리 플로우

```
[아바타 생성 요청]
       ↓
[AvatarService.createAvatar()]
       ↓
[Avatar 저장 (트랜잭션)]
       ↓
[AvatarCreatedEvent 발행]
       ↓
[트랜잭션 커밋]
       ↓ (AFTER_COMMIT)
[AvatarEventListener.handleAvatarCreated()]
       ↓ (@Async)
[VoiceService.processVoiceCloningAsync()]
       ↓
[1] GCP에서 음성 파일 다운로드
       ↓
[2] Minimax 파일 업로드 (voice_clone purpose)
       ↓
[3] Minimax voice_clone API 호출 → voiceId 생성
       ↓
[4] 설문 응답에서 LANGUAGE_STYLE 확인
       ↓
[5] 3개 VoiceType별 T2A API 호출 → 음성 생성
       ↓
[6] GCP 업로드 및 DB 저장
       ↓
[7] Minimax voice 모델 삭제 (Slot 정리)
```

### 주요 기술적 결정

- **@TransactionalEventListener**: 트랜잭션 커밋 후 이벤트 처리로 데이터 일관성 보장
- **@Async**: 비동기 실행으로 사용자 응답 블로킹 방지
- **minimaxFileId 재사용**: Avatar에 저장하여 중복 업로드 방지
- **Voice 모델 삭제**: Minimax Slot 제한(10개) 대응

### 변경/신규 파일

| 파일 | 변경 내용 |
|------|-----------|
| `module/avatar/event/AvatarCreatedEvent.java` | 아바타 생성 이벤트 (신규) |
| `module/avatar/event/AvatarEventListener.java` | 이벤트 리스너 (신규) |
| `module/avatar/application/AvatarService.java` | 이벤트 발행 로직 추가 |
| `module/avatar/domain/Avatar.java` | `minimaxFileId`, `promptAudioFileId` 필드 추가 |
| `module/voice/domain/value/VoiceType.java` | 존댓말/반말 텍스트 분리 |
| `module/voice/application/VoiceService.java` | 비동기 음성 클론 로직 구현 |
| `module/voice/presentation/VoiceController.java` | 음성 URL 조회 API |
| `module/voice/presentation/VoiceControllerDocs.java` | Swagger 문서 (신규) |
| `common/exception/value/ErrorCode.java` | `INSUFFICIENT_VOICE` 에러 코드 추가 |

## Why

### 이벤트 기반 비동기 처리 선택 이유

1. **트랜잭션 안정성**: `@Async`만 사용하면 트랜잭션 커밋 전에 비동기 스레드가 실행되어 Avatar를 찾을 수 없음
2. **관심사 분리**: AvatarService는 이벤트만 발행하고, 음성 클론 로직은 별도 리스너에서 처리
3. **확장성**: 향후 다른 후처리 작업 추가 시 리스너만 추가하면 됨

### VoiceType 분리 이유

- 같은 상황에서 존댓말/반말에 따라 다른 대사 필요
- 예: "지금 가고 있어!" (반말) vs "지금 가고 있어요!" (존댓말)

### Full URL 반환 이유

- 클라이언트에서 상대 경로를 조합할 필요 없음
- 스토리지 URL 변경 시 백엔드에서만 수정하면 됨

## Caution

- **Minimax Slot 제한**: 동시에 10개까지만 voice 모델 유지 가능 → 사용 후 반드시 삭제
- **INSUFFICIENT_VOICE (2052)**: 음성 파일이 너무 짧거나 품질이 낮으면 발생
- **비동기 실패 추적**: 비동기 작업 실패 시 로그로만 확인 가능 (사용자에게 즉시 알림 없음)
- **voicePath 필수**: Avatar 생성 시 음성 파일이 없으면 음성 클론 스킵됨

## API

### GET /api/v1/avatars/{avatarId}/voices

음성 타입별 음성 URL을 조회합니다.

**Request**
```
GET /api/v1/avatars/{avatarId}/voices?type=GREETING
```

**Parameters**
| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| avatarId | UUID | O | 아바타 ID |
| type | VoiceType | O | GREETING, GETTING_READY, ENDING |

**Response (200)**
```json
{
    "status": 200,
    "message": "음성을 조회했습니다.",
    "data": {
        "voiceType": "GREETING",
        "voiceUrl": "https://storage.googleapis.com/remeet-storage/voices/xxx_greeting_123.mp3"
    }
}
```

**Response (404)**
```json
{
    "status": 404,
    "code": "VOICE_NOT_FOUND",
    "message": "음성 데이터가 존재하지 않습니다.",
    "errors": []
}
```

## VoiceType 대사 목록

| VoiceType | 반말 (informal) | 존댓말 (formal) |
|-----------|-----------------|-----------------|
| GREETING | 지금 가고 있어! 조금만 기다려줘 얼른 같이 사진 찍고 싶다 | 지금 가고 있어요! 잠시만 기다려주세요 |
| GETTING_READY | 오늘 재밌게 사진 찍자 기대된다! | 오늘 재밌게 사진 찍어봐요! |
| ENDING | 너무 즐거웠어! 다음에 또 같이 찍자! | 너무 즐거웠어요. 다음에 또 뵐게요! |

## Test Plan

1. 음성 파일이 포함된 아바타 생성 API 호출
2. 로그에서 비동기 음성 클론 처리 확인:
   ```
   비동기 음성 클론 시작 - avatarId: xxx
   [1단계] 파일 업로드 완료 - voiceCloneFileId: xxx
   [2단계] 보이스 모델 생성 완료 - voiceId: xxx
   [3단계] 언어 스타일 확인 완료 - isFormal: false
   [4단계] GREETING 음성 생성 시작
   [4단계] GREETING 음성 저장 완료
   ...
   비동기 음성 클론 완료 - avatarId: xxx
   ```
3. 음성 URL 조회 API 호출하여 Full URL 확인
4. 설문에서 "존댓말" 선택 후 아바타 생성하여 formal 텍스트 적용 확인
