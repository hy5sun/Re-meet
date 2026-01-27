# 통합 문서 관리 전략 (Documentation Strategy)

<role_definition>
이 문서는 Remeet 프로젝트의 모든 문서 작성자를 위한 통합 문서 관리 전략입니다. 기획서(PRD), 아키텍처 문서(ERD, ADR), 개발 가이드 등 모든 문서의 구조화, 네이밍, 버전 관리 규칙을 정의하며, 멀티 AI 에이전트 협업 환경에서의 문서 충돌 방지 전략을 제시합니다.

**적용 대상:**
- 모든 문서 작성자 (개발자, PM, 디자이너)
- 멀티 AI 에이전트 (Gemini, Claude) 협업 환경
- 기획/아키텍처/개발 가이드 문서 작성
</role_definition>

---

## 목차
1. [핵심 원칙](#1-핵심-원칙)
2. [디렉토리 구조 설계](#2-디렉토리-구조-설계)
3. [네이밍 컨벤션](#3-네이밍-컨벤션)
4. [멀티 AI 에이전트 협업 전략](#4-멀티-ai-에이전트-협업-전략)

---

<critical_rules priority="highest">
## Critical Rules - 문서 관리 필수 규칙

<rule id="1" category="principles" severity="critical">
## 1. 핵심 원칙

**RULE**: 모든 프로젝트 문서는 **단일 진실 공급원(Single Source of Truth)**, **번호 기반 정렬**, **에이전트 중립적 콘텐츠** 원칙을 따릅니다.

**WHY**:
- **단일 진실 공급원**: 문서 중복과 불일치 방지, 최신 정보 접근 용이
- **번호 기반 정렬**: 읽는 순서와 중요도를 시각적으로 표현, 온보딩 효율성 향상
- **에이전트 중립적 콘텐츠**: AI 도구에 독립적인 문서 구조로 장기적 유지보수성 확보

### 1.1. 단일 진실 공급원 (Single Source of Truth)

**RULE**: 모든 프로젝트의 최상위 아키텍처와 기획은 Root `docs/`에서 관리하며, 하위 프로젝트 내 `docs/`는 구현 세부 사항만 다룹니다.

**WHY**: 중복 문서로 인한 버전 불일치 방지, 전체 팀이 동일한 정보 공유, 단일 문서 업데이트로 전체 동기화합니다.

<example type="incorrect">
```text
# ❌ BAD: 동일한 정보가 여러 곳에 분산
/docs/PRD-DietCoach-v1.md
/remeet-be/docs/PRD-DietCoach-v1.md  # ← 중복!
/remeet-fe/docs/PRD-DietCoach-v1.md  # ← 중복!
# 문제: 어느 것이 최신인지 불명확, 3곳 모두 수정 필요
```
</example>

<example type="correct">
```text
# ✅ GOOD: Root docs에 기획, 하위 프로젝트는 구현만
/docs/10_PLANNING/PRD/PRD-DietCoach-v1.md  # ← 유일한 진실
/remeet-be/docs/api-implementation-notes.md  # ← 구현 세부사항만
/remeet-fe/docs/ui-component-guide.md  # ← 구현 세부사항만
```
</example>

### 1.2. 번호 기반 정렬 (Ordered by Number)

**RULE**: 폴더와 파일명에 번호를 매겨 읽는 순서와 중요도를 강제합니다.

**WHY**: 신규 팀원 온보딩 시 문서 읽는 순서 명확, 중요도를 시각적으로 표현, 자동 정렬로 가독성 향상합니다.

<example type="incorrect">
```text
# ❌ BAD: 알파벳순 정렬로 읽는 순서 불명확
docs/
├── ARCHITECTURE/  # ← 알파벳순 첫 번째지만 나중에 읽어야 함
├── ONBOARDING/
└── PLANNING/
```
</example>

<example type="correct">
```text
# ✅ GOOD: 번호로 읽는 순서 강제
docs/
├── 00_ONBOARDING/      # ← 1순위: 먼저 읽어야 함
├── 10_PLANNING/        # ← 2순위
└── 20_ARCHITECTURE/    # ← 3순위
```
</example>

### 1.3. 에이전트 중립적 콘텐츠 (Agent-Agnostic Content)

**RULE**: 문서는 '누가(Gemini/Claude)' 썼느냐보다 '무엇(PRD/API)'인가에 따라 분류하며, 에이전트의 Memory/Context는 별도로 격리합니다.

**WHY**: AI 도구 변경 시에도 문서 재분류 불필요, 장기적 유지보수성 확보, 에이전트별 설정 변경이 문서 구조에 영향 없음입니다.

<example type="incorrect">
```text
# ❌ BAD: AI 도구별로 분류
docs/
├── GEMINI_DOCS/
│   ├── PRD-DietCoach.md  # ← Gemini가 작성
│   └── ERD-Member.md
└── CLAUDE_DOCS/
    └── API-Member.md  # ← Claude가 작성
# 문제: AI 도구 변경 시 전체 재분류 필요
```
</example>

<example type="correct">
```text
# ✅ GOOD: 문서 유형별로 분류
docs/
├── 10_PLANNING/
│   └── PRD/
│       └── PRD-DietCoach-v1.md
└── 20_ARCHITECTURE/
    └── ERD/
        └── ERD-Member-v1.md


docs/90_AGENTS/  # ← AI별 설정만 별도 관리
├── GEMINI/
│   └── GEMINI_MEMORY.md
└── CLAUDE/
    └── CLAUDE_PROMPT.md
```
</example>
</rule>

---

<rule id="2" category="structure" severity="critical">
## 2. 디렉토리 구조 설계

**RULE**: Root `docs/`를 계층형 + 번호 매기기 방식으로 구성하며, 00-90 범위의 번호를 사용합니다.

**WHY**: 일관된 구조로 문서 탐색 용이, 번호로 우선순위 명확, 카테고리별 집중도 향상합니다.

<example type="correct">
```text
docs/
├── 00_ONBOARDING/          # 프로젝트 진입점, 컨벤션, 환경 설정 가이드
│   ├── CONVENTION.md       # Git, MR, Issue 규칙
│   ├── CODING_STANDARD.md  # 백엔드 코딩 표준
│
├── 10_PLANNING/            # 기획, 요구사항, 로드맵
│   ├── PRD/                # 제품 요구사항 문서 (Product Requirement Doc)
│   ├── USER_FLOW/          # 사용자 흐름, 시나리오
│   └── ROADMAP.md          # 전체 일정
│
├── 20_ARCHITECTURE/        # 시스템 설계, DB, 인프라
│   ├── SYSTEM_DESIGN.md    # 시스템 아키텍처
│   └── ERD/                # ERD 텍스트/이미지
│    
│
├── 30_MODULES/             # 각 서브 프로젝트별 상세 문서 (설계 레벨)
│   ├── BE_Remeet/          # backend
│   └── FE_Remeet/          # frontend
│
├── 90_AGENTS/              # AI 에이전트 전용 구역 (Context, Rules)
│   ├── COMMON_RULES.md     # 모든 AI가 공유해야 할 공통 규칙
│   ├── GEMINI/             # Gemini 전용 메모리/로그
│   └── CLAUDE/             # Claude 전용 메모리/로그
│
└── 99_ARCHIVE/             # 더 이상 유효하지 않은 문서 (삭제 대신 보관)
```
</example>

**번호 범위 규칙:**
- `00-09`: 온보딩 및 기본 규칙
- `10-19`: 기획 및 요구사항
- `20-29`: 아키텍처 및 설계
- `30-89`: 모듈별 상세 문서
- `90-98`: AI 에이전트 전용
- `99`: 아카이브
</rule>

---

<rule id="3" category="naming" severity="high">
## 3. 네이밍 컨벤션

**RULE**: 파일 이름만 보고도 문서의 종류, 내용, 상태를 알 수 있어야 합니다.

**WHY**: 파일 탐색 시간 단축, 버전 관리 용이, 문서 유형별 빠른 필터링 가능합니다.

### 3.1. 기획 및 설계 문서 (버전 관리 중요)

**형식**: `{Type}-{Subject}-v{Version}.md`

<example type="correct">
```bash
# ✅ GOOD: 명확한 타입 + 주제 + 버전
PRD-DietCoach-v1.0.md         # 기획서
ERD-UserTable-v2.1.md         # DB 설계
ADR-001-RedisSession.md       # 아키텍처 결정 (버전 대신 일련번호)
TECH-OAuth2Research-v1.md     # 기술 검토서
```
</example>

<example type="incorrect">
```bash
# ❌ BAD: 타입 불명확, 버전 없음, 주제 모호
diet_coach_plan.md            # ← 타입 불명확 (기획? 설계?)
erd.md                        # ← 주제 없음 (어떤 테이블?)
session_decision_final.md     # ← "final"은 버전이 아님
```
</example>

### 3.2. 로그 및 리포트 (날짜 관리 중요)

**형식**: `{YYYYMMDD}-{Type}-{Description}.md`

<example type="correct">
```bash
# ✅ GOOD: 날짜 우선 + 타입 + 설명
20251205-MEETING-Weekly.md
20251205-BUG-LoginError.md
20251205-TEST-GEvalResult.md
```
</example>

### 3.3. 분류 접두어 (Prefix) 권장

| Prefix | 의미 | 예시 |
|--------|------|------|
| `PRD` | 요구사항 정의서 | PRD-DietCoach-v1.md |
| `TECH` | 기술 검토서 | TECH-OAuth2-v1.md |
| `ADR` | 아키텍처 결정 기록 | ADR-001-RedisSession.md |
| `MANUAL` | 사용자/운영 매뉴얼 | MANUAL-Deploy-v1.md |
| `GUIDE` | 개발 가이드 | GUIDE-Testing-v1.md |
</rule>

---

<rule id="4" category="collaboration" severity="high">
## 4. 멀티 AI 에이전트 협업 전략

**RULE**: Gemini, Claude 등 여러 AI가 서로 덮어쓰거나 문맥을 잃지 않게 하기 위해 `90_AGENTS/` 폴더를 활용합니다. 각 에이전트는 자신의 전용 폴더에서 기억이나 설정을 관리합니다.

**WHY**: AI별 설정/메모리 격리로 충돌 방지, 공통 규칙으로 일관성 확보.

### 4.1. `90_AGENTS/` 폴더 활용

**RULE**: 각 AI 에이전트는 자신의 "기억"이나 "설정"을 관리하는 전용 폴더를 가집니다.

<example type="correct">
```text
docs/90_AGENTS/
├── COMMON_RULES.md          # ← 모든 AI가 준수해야 할 헌법
├── GEMINI/                  # ← Gemini 전용
└── CLAUDE/                  # ← Claude 전용
```
</example>

### 4.2. 공통 규칙 (`COMMON_RULES.md`)

**RULE**: 모든 AI 에이전트가 반드시 읽어야 하는 "헌법" 같은 파일을 유지합니다. 이 파일만 수정하면 모든 AI의 행동이 동시에 업데이트됩니다.
</rule>

---

<rule id="5" category="duplication" severity="high">
## 5. 중복 문서 관리 전략

**RULE**: `00_ONBOARDING` 폴더의 문서 내용이 다른 폴더(예: `20_ARCHITECTURE`, `30_MODULES`)의 내용과 중복되는 경우, **`00_ONBOARDING` 문서를 간소화하고 원본 문서를 참조(링크)하도록 작성**합니다.

**WHY**: 정보의 중복 정의를 피하고, 상세 내용은 해당 도메인/모듈 폴더에서 관리하여 유지보수성을 높입니다. 온보딩 문서는 인덱스 역할을 수행합니다.
</rule>

</critical_rules>


---

**문서 버전**: 2.1
**최종 업데이트**: 2026-01-26
**변경 이력**:
- v2.1 (2026-01-26): 메타데이터/참조링크 제거, 중복 관리 규칙 추가
- v2.0 (2026-01-26): DTO record 형식 명시, dto 폴더 위치 변경 (`domain/` → `dto/`), 구현 현황 업데이트
v1.0 (2025-12-05): 초기 버전
