# Chatbot Module Refactoring (Code Review Feedback)

## Background / Context
- **Code Review 반영**: 팀원 코드 리뷰를 기반으로 Chat Module의 설계를 개선했습니다.
- **Enum 역할 분리**: `PromptType`이 대화 스타일 등 세부 속성까지 포함하고 있어, 이를 분리하여 `PromptType`은 AI 모델 역할만, 세부 스타일은 `QuestionCategory`를 사용하도록 변경했습니다.
- **Repository 구조 개선**: DIP 원칙 준수를 위해 4-File Repository Pattern을 적용했습니다.
- **표준 기술 도입**: `CreateChatSessionRequest` DTO를 `record`로 변환하고, GPT 호출 시 `RestTemplate` 대신 `WebClient`를 도입했습니다.

## Decision

### 1. Enum 분리 및 활용
- **변경 전**: `PromptType`에 `LANGUAGE_STYLE` 등이 포함됨.
- **변경 후**:
  - `PromptType`: `VIDEO`, `CHAT`, `SPEECH` (AI 역할 구분)
  - `QuestionCategory`: `LANGUAGE_STYLE`, `DIALOGUE_STYLE`, `SHARED_MEMORY` 등 (세부 프롬프트 속성)
- **이유**: 역할과 책임의 명확한 분리. `SurveyQuestion`과의 정합성 유지.

### 2. Repository Pattern 적용
- `ChatMessageRepository` (Domain Interface) 도입.
- `ChatMessageJpaRepository` (JPA Implementation) 분리.
- `ChatMessageRepositoryImpl` (Helper) 구현.
- **이유**: Service 계층이 JPA에 직접 의존하지 않도록 하여 결합도를 낮춤.

### 3. DTO & WebClient
- `CreateChatSessionRequest` -> Java `record` 사용 (불변성, 간결함).
- `GptService` -> `WebClient` (Non-blocking I/O 준비, 프로젝트 표준 준수).

## Caution
- **SurveyQuestion 데이터**: 기존 DB에 `PromptType`으로 저장된 카테고리 정보가 있다면 `QuestionCategory`로 마이그레이션이 필요할 수 있습니다. (현재 코드는 `QuestionCategory` Enum을 사용)
- **QueryDSL**: `build.gradle` 설정이 복구되었으므로, 빌드 시 `QueryDSL` 관련 클래스가 정상 생성되는지 확인 필요.

## Test Plan
- **Unit Test**: `ChatService` 테스트 코드 실행하여 리팩토링 후 로직 검증.
- **Manual Test**: 채팅방 생성 및 메시지 전송 시 GPT 응답이 정상적으로 오는지 확인.
