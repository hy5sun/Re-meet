# 통합 문서 관리 전략 (Documentation Strategy)

<role_definition>
이 문서는 Remeet 프로젝트의 모든 문서 작성자를 위한 통합 문서 관리 전략입니다. 기획서(PRD), 아키텍처 문서(ERD, ADR), 개발 가이드 등 모든 문서의 구조화, 네이밍, 버전 관리 규칙을 정의하며, 멀티 AI 에이전트 협업 환경에서의 문서 충돌 방지 전략을 제시합니다.
</role_definition>

## Critical Rules - 문서 관리 필수 규칙

<rule id="1" category="principles" severity="critical">
## 1. 핵심 원칙

**RULE**: 모든 프로젝트 문서는 **단일 진실 공급원(Single Source of Truth)**, **번호 기반 정렬**, **에이전트 중립적 콘텐츠** 원칙을 따릅니다.

**WHY**:
- **단일 진실 공급원**: 문서 중복과 불일치 방지, 최신 정보 접근 용이
- **번호 기반 정렬**: 읽는 순서와 중요도를 시각적으로 표현, 온보딩 효율성 향상
- **에이전트 중립적 콘텐츠**: AI 도구에 독립적인 문서 구조로 장기적 유지보수성 확보


### 1.1. 번호 기반 정렬 (Ordered by Number)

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

