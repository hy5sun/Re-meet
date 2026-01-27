# Remeet 프로젝트 구조 가이드 (Project Structure Guide)

<role_definition>
이 문서는 Remeet 백엔드의 아키텍처와 패키지 구조를 정의합니다. 모든 백엔드 개발자는 이 구조를 준수하여 일관된 코드베이스를 유지해야 하며, 모듈 단위 구조 원칙을 반드시 따라야 합니다.

**적용 대상:**
- Spring Boot 백엔드 개발자
- 신규 도메인 모듈 설계 및 구현
- 코드 리뷰 시 구조 준수 검증
</role_definition>

---

## 목차
1. [아키텍처 철학](#1-아키텍처-철학)
2. [최상위 구조](#2-최상위-구조)
3. [공통 모듈 (Common)](#3-공통-모듈-common)
4. [도메인 모듈 (Module)](#4-도메인-모듈-module)
5. [의존성 규칙](#5-의존성-규칙)
6. [구현 완료 모듈 현황](#6-구현-완료-모듈-현황)

---

<critical_rules priority="highest">
## Critical Rules - 프로젝트 구조 필수 규칙

<rule id="1" category="architecture" severity="critical">
## 1. 아키텍처 철학

**RULE**: Remeet은 **모듈 단위 구조 + Domain/Infrastructure 분리**를 기본으로 합니다.

**WHY**:
- **관심사 분리(SoC)**: 도메인 로직과 데이터 접근을 분리하여 변경 영향 최소화
- **확장성**: 도메인별 독립성이 높아 병렬 개발과 유지보수 용이
- **가독성**: 패키지 구조가 단순해 코드 탐색 비용 감소
</rule>

---

<rule id="2" category="structure" severity="high">
## 2. 최상위 구조

**RULE**: 기본 패키지 경로는 `com.comment.webcut`이며, 전역 공통 모듈(`common`)과 도메인별 모듈(`module`)로 분리합니다.

```text
com.comment.webcut
├── WebcutApplication.java
├── common                  # 전역 공통 모듈
└── module                  # 도메인별 비즈니스 모듈
```
</rule>

---

<rule id="3" category="common" severity="medium">
## 3. 공통 모듈 (Common)

**RULE**: 모든 도메인에서 공유하는 공통 요소는 `common` 패키지에 위치합니다.

### 3.1. 목표 구조 (Target Structure)

```text
com.comment.webcut.common
├── auth/                   # 인증/인가 관련
│   ├── annotation/         # @Login 등 커스텀 어노테이션
│   ├── config/             # Security 설정
│   ├── domain/             # AuthDetails 등 인증 도메인
│   ├── filter/             # JWT 필터 등
│   ├── handler/            # 인증 성공/실패 핸들러
│   ├── infrastructure/     # 토큰 저장소 등
│   ├── resolver/           # @Login 파라미터 리졸버
│   ├── service/            # 인증 서비스
│   └── util/               # JWT 유틸 등
├── config/                 # 전역 설정
│   └── interceptor/        # 인터셉터
├── domain/                 # 공통 도메인
│   ├── BaseTimeEntity.java         # created_at, updated_at
│   ├── BaseCreatedTimeEntity.java  # created_at만
│   ├── validator/          # 커스텀 Validator
│   └── value/              # 공통 VO, Enum
├── exception/              # 예외 처리
│   ├── handler/            # GlobalExceptionHandler
│   └── value/              # ErrorCode enum
├── web/
│   └── response/           # Response wrapper 클래스
└── util/                   # 공통 유틸리티
```

### 3.2. 현재 구현 현황

| 패키지 | 상태 | 설명 |
|--------|------|------|
| `domain/` | ✅ 구현됨 | `BaseTimeEntity`, `BaseCreatedTimeEntity` |
| `web/response/` | ✅ 구현됨 | `Response<T>` (ok, create 메서드) |
| `exception/` | ✅ 구현됨 | `BusinessException`, `ErrorCode`, `GlobalExceptionHandler` |
| `auth/` | ⚠️ 부분 구현 | `SecurityConfig` (Security 설정) 구현됨, `@Login` 미구현 |
| `config/` | ⚠️ 부분 구현 | Security 설정 완료, WebMvc 설정 미구현 |
| `util/` | ⏳ 미구현 | 공통 유틸리티 |

### 3.3. 구현된 클래스 상세

| 패키지 | 클래스 | 설명 |
|--------|--------|------|
| `domain` | `BaseTimeEntity` | created_at, updated_at 자동 관리 |
| `domain` | `BaseCreatedTimeEntity` | created_at만 자동 관리 |
| `web/response` | `Response<T>` | API 응답 래퍼 (ok, create 메서드) |
| `exception` | `BusinessException` | 비즈니스 예외 처리 클래스 |
| `exception/value` | `ErrorCode` | 에러 코드 enum (AVATAR_NOT_FOUND, AVATAR_ACCESS_FORBIDDEN 등) |

### 3.4. 미구현 클래스 (구현 필요)

> **참고**: 아래 클래스들은 yumyum-be 프로젝트를 참조하여 구현 예정입니다.

| 패키지 | 클래스 | 설명 | 참조 경로 |
|--------|--------|------|-----------|
| `auth/annotation` | `@Login` | 로그인 사용자 UUID 주입 | yumyum-be 참조 |
| `auth/resolver` | `LoginMemberArgumentResolver` | @Login 처리 | yumyum-be 참조 |
</rule>

---

<rule id="4" category="module" severity="critical">
## 4. 도메인 모듈 (Module)

**RULE**: 각 도메인은 독립적인 패키지로 구성하며, 내부는 `presentation`, `application`, `domain`, `dto`, `infrastructure`로 분리합니다.

**구조 패턴**: `com.comment.webcut.module.{domain-name}`

```text
{domain-name}
├── presentation                # Controller
├── application                 # Service, UseCase
├── domain                      # Entity, VO
│   └── value                   # Enum, VO 패키지 (optional)
├── dto                         # Request/Response DTO (record)
│   ├── request                 # Request DTO
│   └── response                # Response DTO
└── infrastructure              # Repository Implementation
    ├── {Entity}Repository.java     # (Interface) Service가 의존하는 포트
    ├── {Entity}RepositoryImpl.java # (Class) 포트 구현체
    ├── {Entity}DslRepository.java  # (Class) QueryDSL 구현
    └── {Entity}JpaRepository.java  # (Interface) Spring Data JPA
```

<example type="correct">
```text
# ✅ Member 도메인 예시
src/main/java/com/comment/webcut/module/member
├── presentation/
│   └── MemberController.java
├── application/
│   └── MemberService.java
├── domain/
│   ├── Member.java
│   └── value/
│       └── MemberRole.java     # Enum 예시
├── dto/
│   ├── request/
│   │   ├── CreateMemberRequest.java
│   │   └── UpdateMemberInfoRequest.java
│   └── response/
│       ├── MemberDto.java
│       └── MemberDetailResponse.java
└── infrastructure/
    ├── MemberRepository.java       # Interface
    ├── MemberRepositoryImpl.java   # Class
    ├── MemberDslRepository.java    # Class
    └── MemberJpaRepository.java    # Interface
```
</example>

**DTO 규칙**:
- **형식**: Java record 형식 필수 사용
- **Request**: 요청 파라미터, 검증 어노테이션 포함
- **Response**: 응답 데이터, `from()` 정적 팩토리로 Entity → DTO 변환
</rule>

---

<rule id="5" category="dependency" severity="critical">
## 5. 의존성 규칙

**RULE**: 패키지 간 의존성은 단방향이며, 도메인 계층은 인프라 계층에 의존하지 않습니다.

**의존성 방향**:
```
presentation → application → domain
application  → infrastructure
infrastructure → domain
common          (no dependency on module)
```

**규칙 상세**:
1. `presentation`은 `application`만 의존
2. `application`은 `domain`과 `infrastructure`를 참조 가능
3. `domain`은 비즈니스 로직 중심으로 구성하고, 인프라 계층에 의존하지 않음
4. `infrastructure`는 `domain`을 참조 가능
5. `common`은 모듈에 의존하지 않음
</rule>

</critical_rules>

---

## 6. 구현 완료 모듈 현황

현재 `com.comment.webcut.module` 하위에 구현된 도메인 모듈입니다.

### 6.1. 모듈별 계층 구현 현황

| 모듈 | domain | dto | infrastructure | application | presentation |
|------|--------|-----|----------------|-------------|--------------|
| `avatar` | ✅ Entity, Enum | ✅ Request/Response (record) | ✅ Repository | ✅ Service | ⏳ 미구현 |
| `background` | ✅ Entity, Enum | ⏳ 미구현 | ✅ Repository | ⏳ 미구현 | ⏳ 미구현 |
| `member` | ✅ Entity | ⏳ 미구현 | ✅ Repository | ⏳ 미구현 | ⏳ 미구현 |
| `room` | ✅ Entity, Enum | ⏳ 미구현 | ✅ Repository | ⏳ 미구현 | ⏳ 미구현 |
| `shoot` | ✅ Entity | ⏳ 미구현 | ✅ Repository | ⏳ 미구현 | ⏳ 미구현 |
| `term` | ✅ Entity, Enum | ⏳ 미구현 | ✅ Repository | ⏳ 미구현 | ⏳ 미구현 |

### 6.2. 참조 포인트

| 모듈 | 참조 포인트 |
|------|-------------|
| `avatar` | 엔티티 Builder 패턴, 다양한 Enum 사용, **DTO record 구조 (request/response)**, Service 계층 구현 |
| `room` | 복잡한 연관관계 (RoomParticipant) |
| `term` | 약관 동의 패턴 (MemberTerm) |

**신규 모듈 작성 시 참조 권장**:
- **엔티티 구조**: `avatar` 모듈의 Entity, Enum 패턴
- **DTO 구조**: `avatar/dto` 폴더의 record 형식 Request/Response
- **Service 구조**: `avatar/application/AvatarService.java`

---

---

**문서 버전**: 2.1
**최종 업데이트**: 2026-01-26
**변경 이력**:
- v2.1 (2026-01-26): 참조 문서 섹션 삭제
- v2.0 (2026-01-26): DTO record 형식 명시, dto 폴더 위치 변경 (`domain/request|response` → `dto/request|response`), record 형식 명시, avatar 모듈 구현 완료 반영
- v1.0 (2026-01-24): Remeet 구조에 맞춰 전면 수정
