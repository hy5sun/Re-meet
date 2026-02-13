# 설문 기반 AI 프롬프트 생성 시스템

## Background / Context

Remeet 서비스에서 아바타는 단순한 이미지가 아니라, 사용자의 기억 속 인물을 AI로 재현하는 존재다. 아바타 생성 시 사용자가 입력한 설문 응답은 이후 **영상 생성**, **챗봇 대화**, **음성 클론** 등 3개 AI 모듈에서 각각 다른 형태의 프롬프트로 변환되어 사용된다.

이 문서는 **하나의 설문 데이터가 여러 AI 모듈에서 다르게 소비되는 구조**를 설명한다.

## Decision

### 설문 → 프롬프트 변환 아키텍처

```
┌──────────────────────────────────────────────────────────────────┐
│                        설문 입력 (SurveyAnswer)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ 객관식    │  │ 객관식    │  │ 객관식    │  │ 주관식           │  │
│  │ "따뜻함"  │  │ "반말"   │  │ "잔잔한"  │  │ "야 밥은 먹고   │  │
│  │ (prompt)  │  │ (prompt)  │  │ (prompt)  │  │  다니냐? ㅋㅋ"  │  │
│  └──────┬───┘  └──────┬───┘  └──────┬───┘  └────────┬─────────┘  │
│         │             │             │                │             │
└─────────┼─────────────┼─────────────┼────────────────┼─────────────┘
          │             │             │                │
    ┌─────▼─────┐ ┌─────▼─────┐ ┌────▼─────┐   ┌─────▼──────┐
    │ VIDEO     │ │ SPEECH    │ │ VIDEO    │   │ CHAT       │
    │ category: │ │ category: │ │ category:│   │ category:  │
    │ PERSONALITY│ │ LANGUAGE_ │ │ AURA     │   │ SPEECH_    │
    │           │ │ STYLE     │ │          │   │ EXAMPLES   │
    └─────┬─────┘ └─────┬─────┘ └────┬─────┘   └─────┬──────┘
          │             │             │                │
    ┌─────▼─────────────▼─────────────▼────────────────▼──────┐
    │                  SurveyRepository                        │
    │  findPromptsByPromptType()  /  findAllAnswersByAvatarId()│
    └─────┬───────────────┬────────────────────┬──────────────┘
          │               │                    │
    ┌─────▼─────┐  ┌─────▼─────────┐  ┌──────▼──────────┐
    │ Video     │  │ Chat          │  │ Voice           │
    │ Prompt    │  │ Prompt        │  │ (Minimax API    │
    │ Builder   │  │ Builder       │  │  음성 클론)      │
    └───────────┘  └───────────────┘  └─────────────────┘
```

### 핵심 설계 원칙

1. **Single Source of Truth**: 설문 데이터는 `SurveyAnswer` 테이블 하나에만 저장되고, 각 모듈이 필요한 데이터를 `PromptType`과 `QuestionCategory`로 필터링하여 조회한다.

2. **content vs prompt 이중 값**: `SurveyOption`은 사용자에게 보이는 `content`와 AI 프롬프트에 사용되는 `prompt`를 분리한다.
   ```
   content: "따뜻함"           → 프론트엔드 표시용
   prompt:  "Your personality is warm, caring, and affectionate."  → AI 프롬프트 주입용
   ```

3. **객관식/주관식 통합 처리**: `SurveyAnswer.validateAnswer()`가 도메인 레벨에서 답변 유효성을 검증한다.
   - OBJECTIVE → `optionId` 필수, `subjectiveContent` 불허
   - SUBJECTIVE → `optionId` 불허, `subjectiveContent` 허용

### 데이터 흐름: 객관식 vs 주관식

**객관식 (OBJECTIVE)**
```
SurveyAnswer.optionId → SurveyOption.prompt → AI 프롬프트에 삽입
```

**주관식 (SUBJECTIVE)**
```
SurveyAnswer.subjectiveContent → AI 프롬프트에 직접 삽입
```

### QueryDSL 기반 복합 조회

설문 답변 조회 시 **질문-답변-옵션을 3-way JOIN**하고, `CASE WHEN`으로 객관식/주관식을 단일 쿼리로 처리한다.

```java
// SurveyAnswerDslRepository.findQuestionAndAnswerByAvatarId()
jpaQueryFactory
    .select(Projections.constructor(QuestionAndAnswerDto.class,
        surveyQuestion.sortOrder,
        surveyQuestion.title,
        Expressions.cases()
            .when(surveyAnswer.optionId.isNotNull())
            .then(surveyOption.content)        // 객관식 → 옵션 텍스트
            .otherwise(surveyAnswer.subjectiveContent)))  // 주관식 → 직접 입력값
    .from(surveyAnswer)
    .join(surveyQuestion).on(surveyAnswer.questionId.eq(surveyQuestion.id))
    .leftJoin(surveyOption).on(surveyAnswer.optionId.eq(surveyOption.id))
    .where(
        surveyAnswer.memberId.eq(memberId),
        surveyAnswer.avatarId.eq(avatarId))
    .orderBy(surveyQuestion.sortOrder.asc())
    .fetch();
```

- `leftJoin(surveyOption)`: 주관식 답변은 `optionId`가 null이므로 LEFT JOIN 필수
- `Expressions.cases()`: QueryDSL의 CASE WHEN 표현식으로 SQL 레벨에서 분기 처리
- `Projections.constructor()`: DTO 직접 프로젝션으로 N+1 문제 방지

### PromptType 기반 프롬프트 값 조회

특정 AI 모듈에서 필요한 프롬프트 값만 추출하는 전용 쿼리:

```java
// SurveyAnswerDslRepository.findPromptsByPromptType()
jpaQueryFactory
    .select(surveyOption.prompt)
    .from(surveyAnswer)
    .join(surveyQuestion).on(surveyAnswer.questionId.eq(surveyQuestion.id))
    .join(surveyOption).on(surveyAnswer.optionId.eq(surveyOption.id))
    .where(
        surveyAnswer.memberId.eq(memberId),
        surveyAnswer.avatarId.eq(avatarId),
        surveyQuestion.promptType.eq(promptType),
        surveyAnswer.optionId.isNotNull())
    .orderBy(surveyQuestion.sortOrder.asc())
    .fetch();
```

이 쿼리를 통해 `VideoPromptBuilder`는 VIDEO 타입만, `ChatPromptBuilder`는 CHAT + SPEECH 타입만 조회할 수 있다.

## Why

### content와 prompt를 분리한 이유

- **다국어 대응**: UI에는 한국어("따뜻함")를 표시하면서 프롬프트에는 영어("warm, caring, and affectionate")를 사용할 수 있다.
- **프롬프트 품질 독립**: 프롬프트 품질을 개선할 때 사용자 UI에 영향을 주지 않고 `prompt` 컬럼만 수정하면 된다.
- **A/B 테스트**: 같은 선택지에 대해 다른 프롬프트를 실험할 수 있다.

### QuestionCategory를 enum으로 관리하는 이유

- 프롬프트 빌더에서 **타입 안전하게** 특정 카테고리의 답변을 조회할 수 있다.
- `findQuestionsByCategories(List<QuestionCategory>)` — 필요한 카테고리만 DB에서 가져올 수 있다.
- IDE 자동완성과 컴파일 타임 검증이 가능하다.

### 답변 유효성 검증을 도메인 엔티티에 둔 이유

```java
// SurveyAnswer.java
public void validateAnswer(QuestionType questionType) {
    if (questionType == QuestionType.OBJECTIVE) {
        if (this.optionId == null)
            throw new BusinessException(ANSWER_OPTION_REQUIRED);
        if (this.subjectiveContent != null)
            throw new BusinessException(ANSWER_CONTENT_NOT_ALLOWED);
    } else if (questionType == QuestionType.SUBJECTIVE) {
        if (this.optionId != null)
            throw new BusinessException(ANSWER_OPTION_NOT_ALLOWED);
    }
}
```

- **DDD 원칙**: 도메인 규칙은 엔티티가 스스로 검증하여, Service 레이어에 검증 로직이 분산되지 않게 한다.
- **재사용성**: 어떤 서비스에서 `SurveyAnswer`를 생성하든 동일한 검증이 적용된다.

## Caution

### 설문 질문 변경 시 주의

- 질문의 `category`를 변경하면 기존 프롬프트 빌더의 매핑이 깨질 수 있다.
- 새 `QuestionCategory`를 추가하면 해당 카테고리를 사용하는 프롬프트 빌더도 함께 수정해야 한다.
- `active=false`로 비활성화된 질문의 기존 답변은 DB에 남아있지만, 새 아바타 생성 시에는 해당 질문이 노출되지 않는다.

### 주관식 답변 보안

- 사용자 입력값이 AI 프롬프트에 직접 삽입되므로 **프롬프트 인젝션** 위험이 있다.
- `subjectiveContent`는 최대 1000자로 제한된다 (`@Size(max = 1000)`).

## 포트폴리오 어필 포인트

### 1. 설문 기반 다중 AI 프롬프트 생성 시스템

> **하나의 설문 데이터 → 3개 AI 모듈(영상/챗봇/음성)에서 각각 다른 프롬프트로 변환**

- `PromptType`과 `QuestionCategory` enum으로 설문 데이터의 용도를 분류하고, 각 AI 모듈이 필요한 데이터만 필터링하여 조회하는 구조를 설계했습니다.
- 설문 선택지의 `content`(사용자 표시용)와 `prompt`(AI 프롬프트용)를 분리하여, UI 변경 없이 프롬프트 품질을 독립적으로 개선할 수 있는 구조를 만들었습니다.

### 2. QueryDSL CASE WHEN을 활용한 동적 프로젝션

> **객관식/주관식 답변을 단일 쿼리로 처리하는 CASE WHEN 프로젝션**

- 3개 테이블(Answer-Question-Option) JOIN + CASE WHEN 분기로, 객관식은 옵션 텍스트를, 주관식은 직접 입력값을 하나의 DTO로 프로젝션합니다.
- N+1 문제 없이 설문 결과 전체를 한 번의 쿼리로 조회합니다.

### 3. 도메인 엔티티 자체 검증 (Rich Domain Model)

> **답변 유효성 규칙을 Service가 아닌 Entity가 직접 검증**

- `SurveyAnswer.validateAnswer(QuestionType)`으로 객관식-optionId 필수 / 주관식-optionId 불허 규칙을 엔티티 레벨에서 보장합니다.
- DDD의 "도메인 규칙은 도메인 객체가 보호한다" 원칙을 적용했습니다.
