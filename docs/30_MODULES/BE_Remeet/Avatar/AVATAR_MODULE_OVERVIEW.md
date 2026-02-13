# Avatar 모듈 개요

## 1. 모듈 소개

Avatar 모듈은 Remeet 서비스의 핵심 도메인으로, 사용자가 **AI 동반자(아바타)**를 생성하고 관리하는 기능을 담당한다. 아바타 생성 시 이미지, 음성, 설문 응답을 한 번에 받아 처리하며, 설문 데이터는 이후 영상 생성(Video), 챗봇(Chat), 음성 클론(Voice) 등 다른 모듈에서 AI 프롬프트로 변환되어 사용된다.

## 2. 아키텍처

```
┌──────────────────────────────────────────────────────────────┐
│                     Presentation Layer                        │
│  AvatarController              SurveyController              │
│  /api/v1/avatars               /api/v1/avatars/surveys       │
│  (CRUD + Multipart Upload)     (설문 질문/옵션 조회)           │
└──────────────┬─────────────────────────┬─────────────────────┘
               │                         │
┌──────────────▼─────────────────────────▼─────────────────────┐
│                     Application Layer                         │
│  AvatarService                 SurveyService                 │
│  - createAvatar()              - saveSurveyAnswer()          │
│  - getAllAvatars()             - getSurveyAnswer()            │
│  - getAvatarById()            - getSurveyQuestionAndOptions()│
│  - deleteAvatarById()         - deleteSurveyAnswer()         │
└──────────┬──────────┬──────────────────┬─────────────────────┘
           │          │                  │
           │    ┌─────▼──────────┐       │
           │    │ Event System   │       │
           │    │ AvatarCreated  │       │
           │    │ Event → Voice  │       │
           │    │ Cloning (Async)│       │
           │    └────────────────┘       │
┌──────────▼─────────────────────────────▼─────────────────────┐
│                    Infrastructure Layer                        │
│  AvatarRepository (DIP)        SurveyRepository (DIP)        │
│  ├─ AvatarRepository (I/F)     ├─ SurveyRepository (I/F)    │
│  ├─ AvatarRepositoryImpl       ├─ SurveyRepositoryImpl       │
│  └─ AvatarJpaRepository        ├─ SurveyAnswerDslRepository  │
│                                 ├─ SurveyQuestionDslRepository│
│                                 ├─ SurveyOptionDslRepository  │
│                                 ├─ SurveyAnswerJpaRepository  │
│                                 └─ SurveyOptionJpaRepository  │
└──────────────────────────────────────────────────────────────┘
```

## 3. 도메인 모델

### 3.1 Avatar

아바타의 기본 정보와 파일 경로를 관리하는 루트 엔티티.

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | UUID (BINARY 16) | PK |
| `memberId` | UUID | 소유 회원 ID |
| `imagePath` | String | 아바타 이미지 저장 경로 |
| `thumbnailPath` | String (nullable) | 썸네일 이미지 저장 경로 |
| `voicePath` | String (nullable) | 음성 파일 저장 경로 |
| `minimaxFileId` | String (nullable) | Minimax 음성 클론용 파일 ID |
| `name` | String | 아바타 이름 |
| `description` | String | 아바타 설명 |
| `avatarRole` | String | 아바타의 역할 (예: "할머니", "선생님") |
| `memberRole` | String | 사용자와의 관계 (예: "손자", "제자") |
| `dead` | Boolean | 고인 여부 (기본값: false) |
| `createdAt` | LocalDateTime | 생성 시각 (BaseCreatedTimeEntity) |

### 3.2 설문 시스템 (Survey)

설문 데이터는 3개 엔티티로 구성된다.

**SurveyQuestion** — 설문 질문

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | UUID | PK |
| `promptType` | PromptType | 프롬프트 용도 (VIDEO, CHAT, SPEECH) |
| `type` | QuestionType | 답변 형식 (OBJECTIVE, SUBJECTIVE) |
| `category` | QuestionCategory | 세부 카테고리 (프롬프트 매핑 키) |
| `title` | String | 질문 내용 |
| `required` | Boolean | 필수 여부 (기본값: true) |
| `sortOrder` | Integer | 정렬 순서 |
| `active` | Boolean | 활성화 여부 |

**SurveyOption** — 객관식 선택지

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | UUID | PK |
| `questionId` | UUID | 연결된 질문 ID |
| `content` | String | 사용자에게 표시되는 텍스트 |
| `prompt` | String | AI 프롬프트에 사용될 실제 값 |
| `sortOrder` | Integer | 정렬 순서 |

**SurveyAnswer** — 사용자 답변

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | UUID | PK |
| `memberId` | UUID | 회원 ID |
| `avatarId` | UUID | 아바타 ID |
| `questionId` | UUID | 질문 ID |
| `optionId` | UUID (nullable) | 객관식 선택 옵션 ID |
| `subjectiveContent` | String (nullable) | 주관식 답변 내용 (TEXT) |

### 3.3 PromptType & QuestionCategory

설문 질문은 `PromptType`으로 용도를, `QuestionCategory`로 프롬프트 매핑 키를 구분한다.

| PromptType | 용도 | 사용처 |
|------------|------|--------|
| `VIDEO` | 영상 생성 프롬프트 | VideoPromptBuilder |
| `CHAT` | 챗봇 페르소나 프롬프트 | ChatPromptBuilder |
| `SPEECH` | 음성/대화 스타일 프롬프트 | ChatPromptBuilder |

| QuestionCategory | 한국어명 | PromptType |
|-----------------|---------|------------|
| `AURA` | 분위기 | VIDEO |
| `MOVEMENT` | 움직임 | VIDEO |
| `SMILE` | 표정 | VIDEO |
| `GAZE` | 시선 | VIDEO |
| `LANGUAGE_STYLE` | 언어 스타일 | SPEECH |
| `SPEECH_TEMPO` | 말하는 속도 | SPEECH |
| `DIALOGUE_STYLE` | 대화 스타일 | SPEECH |
| `PERSONALITY` | 성격 키워드 | SPEECH |
| `SPEECH_EXAMPLES` | 말투 예시 | SPEECH |
| `VERBAL_HABITS` | 말버릇 | CHAT |
| `CATCHPHRASE` | 캐치프레이즈 | CHAT |
| `USER_NICKNAME` | 호칭 | CHAT |
| `SHARED_MEMORY` | 공유된 기억 | CHAT |

## 4. API 엔드포인트

### 4.1 아바타 API

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `POST` | `/api/v1/avatars` | 아바타 생성 (multipart) | `@Login` |
| `GET` | `/api/v1/avatars` | 아바타 목록 조회 (페이지네이션) | `@Login` |
| `GET` | `/api/v1/avatars/{avatarId}` | 아바타 상세 조회 | `@Login` |
| `DELETE` | `/api/v1/avatars/{avatarId}` | 아바타 삭제 | `@Login` |

### 4.2 설문 API

| Method | Endpoint | 설명 | 인증 |
|--------|----------|------|------|
| `GET` | `/api/v1/avatars/surveys` | 설문 질문 및 옵션 목록 조회 | 불필요 |

### 4.3 아바타 생성 요청 형식

`POST /api/v1/avatars` — `multipart/form-data`

| Part | 타입 | 필수 | 설명 |
|------|------|------|------|
| `image` | File | O | 아바타 이미지 (jpg, png 등) |
| `voice` | File | X | 음성 파일 (mp3, wav 등) |
| `persona` | JSON | O | 아바타 정보 + 설문 답변 |

**`persona` JSON 구조:**

```json
{
  "avatarInfo": {
    "name": "할머니",
    "description": "항상 따뜻했던 우리 할머니",
    "avatarRole": "할머니",
    "memberRole": "손자",
    "dead": false
  },
  "answers": [
    {
      "questionId": "uuid-...",
      "optionId": "uuid-...",
      "subjectiveContent": null
    },
    {
      "questionId": "uuid-...",
      "optionId": null,
      "subjectiveContent": "야 밥은 먹고 다니냐? ㅋㅋ"
    }
  ]
}
```

### 4.4 아바타 상세 응답

```json
{
  "status": 200,
  "message": "아바타를 상세 조회했습니다.",
  "data": {
    "avatarId": "uuid-...",
    "name": "할머니",
    "description": "항상 따뜻했던 우리 할머니",
    "avatarRole": "할머니",
    "memberRole": "손자",
    "dead": false,
    "imageUrl": "https://storage.googleapis.com/.../avatars/images/xxx.jpg",
    "thumbnailImageUrl": "https://storage.googleapis.com/.../avatars/images-thumb/xxx.jpg",
    "voiceUrl": "https://storage.googleapis.com/.../avatars/voices/xxx.mp3",
    "answers": [
      { "sortOrder": 1, "question": "성격 키워드를 선택하세요", "answer": "따뜻함" },
      { "sortOrder": 2, "question": "말투 예시를 입력하세요", "answer": "야 밥은 먹고 다니냐? ㅋㅋ" }
    ]
  }
}
```

## 5. 파일 저장 경로

| 용도 | 디렉토리 | 형식 |
|------|---------|------|
| 아바타 이미지 | `avatars/images/` | 원본 그대로 |
| 썸네일 이미지 | `avatars/images-thumb/` | JPEG, 최대 200px 너비, 80% 품질 |
| 음성 파일 | `avatars/voices/` | 원본 그대로 |

## 6. 관련 파일

| 파일 | 역할 |
|------|------|
| `module/avatar/domain/Avatar.java` | 아바타 루트 엔티티 |
| `module/avatar/domain/SurveyQuestion.java` | 설문 질문 엔티티 |
| `module/avatar/domain/SurveyOption.java` | 설문 선택지 엔티티 |
| `module/avatar/domain/SurveyAnswer.java` | 설문 답변 엔티티 + 유효성 검증 |
| `module/avatar/domain/value/PromptType.java` | 프롬프트 용도 enum (VIDEO, CHAT, SPEECH) |
| `module/avatar/domain/value/QuestionCategory.java` | 질문 카테고리 enum (14종) |
| `module/avatar/domain/value/QuestionType.java` | 질문 타입 enum (OBJECTIVE, SUBJECTIVE) |
| `module/avatar/application/AvatarService.java` | 아바타 CRUD 비즈니스 로직 |
| `module/avatar/application/SurveyService.java` | 설문 저장/조회/삭제 |
| `module/avatar/event/AvatarCreatedEvent.java` | 아바타 생성 도메인 이벤트 |
| `module/avatar/event/AvatarEventListener.java` | 이벤트 리스너 → 음성 클로닝 트리거 |
| `module/avatar/presentation/AvatarController.java` | 아바타 REST API |
| `module/avatar/presentation/SurveyController.java` | 설문 REST API |
| `module/avatar/presentation/AvatarControllerDocs.java` | Swagger 문서 인터페이스 |
| `module/avatar/presentation/SurveyControllerDocs.java` | Swagger 문서 인터페이스 |
| `module/avatar/infrastructure/AvatarRepository.java` | 아바타 Repository 인터페이스 (DIP) |
| `module/avatar/infrastructure/AvatarRepositoryImpl.java` | 아바타 Repository 구현체 |
| `module/avatar/infrastructure/SurveyRepository.java` | 설문 Repository 인터페이스 (DIP) |
| `module/avatar/infrastructure/SurveyRepositoryImpl.java` | 설문 Repository 구현체 (JPA + QueryDSL 위임) |
| `module/avatar/infrastructure/SurveyAnswerDslRepository.java` | 답변 QueryDSL 쿼리 |
| `module/avatar/infrastructure/SurveyQuestionDslRepository.java` | 질문 QueryDSL 쿼리 |
| `module/avatar/infrastructure/SurveyOptionDslRepository.java` | 선택지 QueryDSL 쿼리 |
