# Remeet 협업 컨벤션

<role_definition>
이 문서는 Remeet 프로젝트의 모든 팀원이 준수해야 하는 협업 컨벤션입니다. Git 워크플로우, 이슈/MR 관리, CI/CD 전략을 정의하며, 효율적인 협업과 코드 품질 유지를 위한 필수 규칙을 제시합니다.

**적용 대상:**
- 모든 Remeet 프로젝트 기여자 (백엔드, DevOps)
- GitHub Issue, Merge Request, Git Commit 작업
- CI/CD 파이프라인 설정 및 관리
</role_definition>

---

## 목차
1. [협업 워크플로우](#1-협업-워크플로우)
2. [Git 컨벤션](#2-git-컨벤션)
3. [Issue 관리 규칙](#3-issue-관리-규칙)
4. [Merge Request 규칙](#4-merge-request-규칙)
5. [브랜치 전략](#5-브랜치-전략)
6. [CI/CD 전략](#6-cicd-전략)
7. [기술 스택](#7-기술-스택)
8. [응답 및 예외 처리](#8-응답-및-예외-처리)
9. [민감 정보 관리](#9-민감-정보-관리)
10. [모니터링 전략](#10-모니터링-전략)

---

<critical_rules priority="highest">
## Critical Rules - 협업 필수 규칙

<rule id="1" category="workflow" severity="critical">
## 1. 협업 워크플로우

**RULE**: 모든 작업은 **Issue → 개발 → MR → 리뷰 → Merge → 배포** 순서를 따릅니다.

**WHY**: Issue 기반 기록으로 추적성을 확보하고, MR 리뷰로 품질을 검증하며, main 기준으로 안전하게 배포합니다.

**워크플로우**:
1. Issue 업로드 (작업 크기 최소화: 변경 파일/커밋 과대 방지)
2. 작업 전 Jira 이슈 등록
3. 작업 후 MR 업로드, Mattermost(MM) 전달
4. 리뷰: 상호 리뷰
5. Merge: squash 우선, 불가 시 rebase
6. 자동 배포 (CD): develop 머지 후 진행, 담당 희영
</rule>

---

<rule id="2" category="git" severity="critical">
## 2. Git 컨벤션

**RULE**: 커밋 메시지는 **한글**로 작성하며, `<type>: <제목>` 형식을 사용합니다.

**타입**: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`

<example type="correct">
```bash
# ✅ GOOD
feat: 회원 가입 API 추가
fix: 토큰 만료 시간 계산 오류 수정
docs: API 문서 갱신
```
</example>

<example type="incorrect">
```bash
# ❌ BAD
회원 가입 기능 추가  # ← type 누락
feat: Add signup API  # ← 영어 사용
fix: 버그 수정  # ← 지나치게 모호함
```
</example>

**본문(옵션)**: 제목으로 설명이 부족하면 한 줄 띄우고 `-` 리스트로 변경 이유/영향을 간단히 작성합니다.
</rule>

---

<rule id="3" category="issue" severity="critical">
## 3. Issue 관리 규칙

**RULE**: 모든 Issue는 템플릿을 사용하며, **라벨과 브랜치명을 반드시 지정**합니다.

**제목 규칙**: `[BE] 제목`

**Issue 템플릿**
```markdown
### ⚠️ 이슈 작성 전 유의사항
> **필독해 주세요!**
> - 이슈를 만들기 전, **한 이슈에 너무 많은 책임**을 부여하지 않았는지 한 번 더 생각해 주세요.

---

## 🔀 브랜치명 (branch)
> 예: feature/back-#{이슈번호}-login, feature/front-#{이슈번호}-member
---

## 📝 작업 상세 내용 (description)
- [ ] TODO
```
</rule>

---

<rule id="4" category="pull-request" severity="critical">
## 4. Merge Request 규칙

**RULE**: 모든 MR은 템플릿을 사용하며, Issue를 반드시 연결합니다.

**제목 예시**: `[BE] feat: 회원 가입 API 추가`

**MR 템플릿**
```markdown
## 🔗 관련 이슈
<!-- 해결됐다면 Closes #{issue-number} -->
<!-- 이슈 Close 없이 관련있는 이슈를 태그하고 싶다면 relates to #{issue-number} -->

## 📌 작업 요약
<!-- 이 MR의 목적과 주요 변경 사항을 간단히 설명해주세요 -->

## 🔍 주요 변경 사항
<!-- bullet point로 주요 변경 사항을 나열해주세요 -->
-
-
-

## 👀 리뷰어 체크 포인트
<!-- 리뷰어가 특별히 확인해야 할 부분이 있다면 언급해주세요 -->

## 💬 기타 코멘트
<!-- 추가로 공유할 내용이 있다면 여기에 적어주세요 -->
```
</rule>

---

<rule id="5" category="branch" severity="high">
## 5. 브랜치 전략

**RULE**: 배포 브랜치는 `main`, 개발 기본 브랜치는 `develop`입니다.

**브랜치 규칙**:
- `feature/back-#이슈번호-이름`
- `hotfix/back-#이슈번호-이름`
- `main`, `develop`

<example type="correct">
```bash
feature/#3-member-signup
hotfix/#7-token-expire
```
</example>
</rule>

---

<rule id="6" category="cicd" severity="critical">
## 6. CI/CD 전략

**RULE**: `develop`은 CI 전용, `main`은 CD 포함 배포 브랜치로 운영합니다.

**WHY**: 개발 단계에서 빠른 피드백을 받고, 배포는 main 기준으로 안정적으로 진행합니다.

**도구**: Jenkins + Docker 기반 파이프라인
</rule>

---

<rule id="7" category="tech-stack" severity="medium">
## 7. 기술 스택

**Backend**: Java 17, Spring Boot 3.5.9, Spring Data JPA, QueryDSL, Spring Security, JWT, Redis (Spring Session), WebSocket, Mail

**DB**: MySQL 8.0 (prod), H2 (test)

**Build**: Gradle (Wrapper), Packaging: `jar`, 설정 파일: `application.yml`

**Docs**: Swagger (SpringDoc OpenAPI)

**Deploy**: AWS EC2

### 7.1. JPA vs QueryDSL 사용 기준
**JPA 기본 메서드**
- 단순 CRUD, 고정 조건 1~2개 조회 (예: `findByEmail`, `existsByNickname`)
- 빠른 구현이 필요할 때

**QueryDSL**
- 동적 조건, 복잡한 조인/집계, DTO 직접 조회
- 성능 최적화 및 타입 안정성 확보가 필요한 경우
</rule>

---

<rule id="8" category="api-response" severity="high">
## 8. 응답 및 예외 처리

**RULE**: 모든 API는 일관된 응답 포맷을 사용하며, 에러 코드는 **enum**으로 관리합니다.

<example type="correct">
```json
// ✅ 에러 응답
{
  "status": 400,
  "errorCode": "INVALID_INPUT_VALUE",
  "message": "올바르지 않은 입력값입니다.",
  "errors": [
    {
      "field": "password",
      "value": "",
      "reason": "비밀번호를 입력해주세요."
    }
  ]
}

// ✅ 정상 응답
{
  "status": 201,
  "message": "정상적으로 회원가입 되었습니다.",
  "data": {
    "nickname": "string",
    "createdAt": "2026-01-24T10:00:00Z",
    "updatedAt": "2026-01-24T10:00:00Z"
  }
}
```
</example>

**에러 리스트**: 400 계열 외에는 빈 배열(`[]`) 유지
</rule>

---

<rule id="9" category="security" severity="critical">
## 9. 민감 정보 관리

**RULE**: 민감 정보는 `.env` 또는 별도 설정 저장소(서브 레포)로 관리하며, 본 레포에 커밋하지 않습니다.
</rule>

---


</critical_rules>


