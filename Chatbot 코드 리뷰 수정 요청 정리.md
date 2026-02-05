# Chat Module 코드 리뷰 수정 요청 정리

본 문서는 Chat Module MR에 대해 팀원 리뷰를 기반으로 한 수정 요청 사항을 취합한 문서입니다.  
충돌 해결은 완료되었으며, 아래 항목들은 **컨벤션 및 구조 개선 목적의 수정 요청**입니다.

---

## 1. Enum 설계 분리 요청 (Category → PromptType 분리)

### 현황
- `Category` enum에 다음과 같은 값들이 추가됨:
  - LANGUAGE_STYLE
  - DIALOGUE_STYLE
  - PERSONALITY
  - VERBAL_HABITS
  - USER_NICKNAME
  - SHARED_MEMORY

### 리뷰 의견
- 해당 Enum은 **비디오 관련 이슈에서 PromptType 용도로 수정된 Enum**임
- `VIDEO`, `CHAT`, `SPEECH` 처럼  
  **어떤 AI 모델의 프롬프트로 사용될지를 구분하기 위한 목적**
- 현재 추가된 값들은 **PromptType의 역할이 아니라 질문/도메인 카테고리 성격**

### 요청 사항
- `Category` enum은 `VIDEO / CHAT / SPEECH` 중심의 **PromptType 역할로 유지**
- 언어 스타일, 대화 스타일, 성격 등은 **별도의 Enum(ChatCategory)**으로 분리하는 것이 적절

---

## 2. Request DTO는 record 사용 (컨벤션)

### 대상
- `CreateChatSessionRequest`

### 리뷰 의견
- 프로젝트 컨벤션상 **Request DTO는 record 사용**
- 현재 class + Lombok 조합은 컨벤션에 맞지 않음

### 요청 사항
- `CreateChatSessionRequest`를 `record`로 변경

---

## 3. JPA Repository 네이밍 컨벤션

### 대상
- `ChatMessageRepository`

### 리뷰 의견
- JPA Repository는 컨벤션상  
  `~JpaRepository` 네이밍을 사용

### 요청 사항
- `ChatMessageRepository` → `ChatMessageJpaRepository` 로 변경
- 사용처가 있다면 함께 수정

---

## 4. RestTemplate → WebClient 사용 요청

### 대상
- `GptService`

### 리뷰 의견
- RestTemplate 사용도 가능하나,
- 프로젝트에서는 **WebClient를 표준으로 사용 중**
- 이미 WebClient 설정이 프로젝트에 존재함

### 요청 사항
- `RestTemplate` 대신 `WebClient` 사용
- 자세한 내용은 아래 문서 참고:
  - `docs/IMPLEMENTATION_WEBCLIENT_CONFIG.md`

---

## 5. @Valid 어노테이션 추가

### 대상
- `ChatController`의 `@RequestBody` 파라미터

### 리뷰 의견
- `@RequestBody`에 `@Valid`를 붙여야
  DTO 내부 validation annotation이 정상 동작함

### 요청 사항
- `@RequestBody` 앞에 `@Valid` 추가

---

## 6. QueryDSL 설정 삭제 관련 요청

### 대상
- `backend/build.gradle`

### 현황
- QueryDSL 관련 설정이 제거됨

### 리뷰 의견
- 프로젝트에서 QueryDSL을 사용 중
- 해당 설정 삭제 시 다음 문제 발생 가능:
  - Q 클래스가 `build/generated/apt` 등 다른 위치에 생성
  - IDE에서 Q 클래스 인식 불가 (빨간 줄)
  - `clean` 시 Q 클래스가 정상적으로 삭제되지 않을 수 있음

### 요청 사항
- 삭제된 QueryDSL 관련 설정을 다시 추가 요청

---

## 정리

- 기능 변경 목적이 아니라 **프로젝트 일관성 유지 목적**