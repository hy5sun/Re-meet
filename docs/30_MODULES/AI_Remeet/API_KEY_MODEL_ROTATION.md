# API 키 & 모델 로테이션 가이드

이 문서는 AI 서버의 **Gemini API 키 로테이션** 및 **Veo 모델 폴백** 전략을 설명합니다.

## 1. 개요

Veo 영상 생성 API는 사용량 제한(Rate Limit)이 있어, 단일 API 키로는 대량 요청 처리가 어렵습니다.
이를 해결하기 위해 다음 전략을 도입했습니다:

- **API 키 로테이션**: 여러 API 키를 Round-Robin 방식으로 분산 사용
- **모델 폴백**: 한 모델의 모든 키가 실패하면 다음 모델로 전환

## 2. 아키텍처

```
요청 수신
  │
  ▼
┌─────────────────────────────────────────────────────┐
│  Model 1 (veo-3.1-fast-generate-preview)            │
│  ┌─────┐  ┌─────┐  ┌─────┐                         │
│  │Key 1│ →│Key 2│ →│Key 3│→ ... (키 개수만큼 시도)   │
│  └─────┘  └─────┘  └─────┘                         │
│     │        │        │                             │
│    429      429      429  → 모든 키 실패            │
└─────────────────────────────────────────────────────┘
                    │
                    ▼ (모델별 cooldown 분리)
┌─────────────────────────────────────────────────────┐
│  Model 2 (veo-2.0-generate-001)                     │
│  ┌─────┐  ┌─────┐  ┌─────┐                         │
│  │Key 1│ →│Key 2│ →│Key 3│→ ... (키 개수만큼 시도)   │
│  └─────┘  └─────┘  └─────┘                         │
└─────────────────────────────────────────────────────┘
                    │
                    ▼
              성공 또는 최종 실패
```

## 3. 설정 방법

### 3.1 환경 변수 (.env)

```bash
# API 키 (쉼표로 구분하여 여러 키 등록)
GEMINI_API_KEYS=AIzaSy...key1,AIzaSy...key2,AIzaSy...key3

# API 키 cooldown 시간 (초) - 429 에러 후 해당 키 비활성화 시간
API_KEY_COOLDOWN_SECONDS=60

# 사용할 모델 목록 (쉼표로 구분, 우선순위 순서)
VEO_MODELS=veo-3.1-fast-generate-preview,veo-2.0-generate-001
```

### 3.2 설정 항목 설명

| 항목 | 설명 | 기본값 |
|------|------|--------|
| `GEMINI_API_KEYS` | Gemini API 키 목록 (필수) | - |
| `API_KEY_COOLDOWN_SECONDS` | 429 에러 발생 시 키 비활성화 시간 | 60초 |
| `VEO_MODELS` | 사용할 모델 목록 (우선순위 순서) | veo-3.1-fast-generate-preview |

## 4. 동작 방식

### 4.1 API 키 로테이션 (`APIKeyManager`)

```python
# Round-Robin 방식으로 키 분배
api_key = api_key_manager.get_key()  # Key1 → Key2 → Key3 → Key1 ...

# 429 에러 발생 시 해당 키 cooldown 등록
api_key_manager.mark_rate_limited(api_key)

# cooldown 중인 키는 자동 스킵
# 60초 후 자동 해제
```

### 4.2 모델 폴백

```python
# 모델 우선순위대로 시도
models = ["veo-3.1-fast-generate-preview", "veo-2.0-generate-001"]

for model in models:
    try:
        # 이 모델로 모든 키 시도
        return try_with_model(model)
    except VeoQuotaExceededError:
        # 모든 키 실패 → 다음 모델로 전환
        continue
```

> 참고: 키 cooldown은 **모델별(scope=model_name)로 분리**해서 관리합니다.
> 즉, Model 1에서 429로 cooldown이 걸린 키라도 Model 2에서는 다시 시도할 수 있습니다(동시 요청 간 전역 reset은 하지 않음).

### 4.3 재시도 횟수

- **재시도 횟수 = API 키 개수**
- 키 1개 → 시도 1/1
- 키 3개 → 시도 1/3, 2/3, 3/3
- 키 5개 → 시도 1/5, 2/5, 3/5, 4/5, 5/5

## 5. 로그 예시

### 5.1 정상 케이스 (첫 번째 키로 성공)

```
[video-id] 모델 1/2 시도: veo-3.1-fast-generate-preview
[video-id] 시도 1/3, 모델: veo-3.1-fast-generate-preview, API 키: ...xQoxEOQ
[video-id] 영상 생성 완료
```

### 5.2 키 로테이션 케이스 (첫 번째 키 실패, 두 번째 키 성공)

```
[video-id] 모델 1/2 시도: veo-3.1-fast-generate-preview
[video-id] 시도 1/3, 모델: veo-3.1-fast-generate-preview, API 키: ...key1
[video-id] API 키 한도 초과 (429), 키: ...key1, 다음 키로 재시도
[video-id] 시도 2/3, 모델: veo-3.1-fast-generate-preview, API 키: ...key2
[video-id] 영상 생성 완료
```

### 5.3 모델 폴백 케이스 (모든 키 실패 → 다음 모델)

```
[video-id] 모델 1/2 시도: veo-3.1-fast-generate-preview
[video-id] 시도 1/2, 모델: veo-3.1-fast-generate-preview, API 키: ...key1
[video-id] API 키 한도 초과 (429), 키: ...key1, 다음 키로 재시도
[video-id] 시도 2/2, 모델: veo-3.1-fast-generate-preview, API 키: ...key2
[video-id] API 키 한도 초과 (429), 키: ...key2, 다음 키로 재시도
[video-id] 모델 'veo-3.1-fast-generate-preview' 실패, 다음 모델로 전환 시도
[video-id] API 키 cooldown 초기화 (새 모델 시도)
[video-id] 모델 2/2 시도: veo-2.0-generate-001
[video-id] 시도 1/2, 모델: veo-2.0-generate-001, API 키: ...key1
[video-id] 영상 생성 완료
```

## 6. API 키 상태 확인

### 6.1 상태 확인 엔드포인트

```
GET /ai/api-keys/status
```

### 6.2 응답 예시

```json
{
  "total_keys": 3,
  "available_keys": 2,
  "scopes": {
    "veo-3.1-fast-generate-preview": {
      "total_keys": 3,
      "available_keys": 2,
      "cooldown_keys": [
        { "key": "...xQoxEOQ", "remaining_seconds": 45.2 }
      ]
    }
  },
  "cooldown_keys": [
    {
      "key": "...xQoxEOQ",
      "scopes": [
        { "scope": "veo-3.1-fast-generate-preview", "remaining_seconds": 45.2 }
      ]
    }
  ]
}
```

## 7. 키 추가/삭제 방법

1. `.env` 파일에서 `GEMINI_API_KEYS` 수정
2. 서버 재시작

```bash
# 키 추가 예시
GEMINI_API_KEYS=key1,key2,key3,key4_new

# 서버 재시작
python -m uvicorn app.main:app --reload
```

> **주의**: 런타임 중 동적 변경은 지원하지 않습니다. 반드시 서버 재시작이 필요합니다.

## 8. 관련 파일

| 파일 | 설명 |
|------|------|
| `ai/config.py` | 환경 변수 설정 로드 |
| `ai/app/api_key_manager.py` | API 키 로테이션 매니저 |
| `ai/app/veo3_client.py` | Veo 영상 생성 클라이언트 (모델 폴백 로직 포함) |

## 9. 주의사항

- **API 키 보안**: `.env` 파일은 절대 Git에 커밋하지 마세요
- **cooldown 시간**: 너무 짧으면 같은 키로 재시도하여 429가 반복될 수 있음 (권장: 60초 이상)
- **모델 우선순위**: 빠른 모델을 먼저, 느리지만 안정적인 모델을 나중에 배치
- **키 개수**: 동시 요청이 많을 경우 키 개수를 늘리는 것을 권장

## 10. 에러 코드

| 에러 | 설명 | 대응 |
|------|------|------|
| `VeoQuotaExceededError` | 모든 모델의 모든 키가 한도 초과 | 키 추가 또는 잠시 후 재시도 |
| `VeoContentFilterError` | 콘텐츠 필터링에 걸림 | 프롬프트/이미지 수정 필요 |
| `VeoGenerationError` | 영상 생성 중 일반 오류 | 로그 확인 후 원인 파악 |
