# Minimax Voice Slot 관리 구현

## Background / Context

Minimax API는 계정당 Voice Slot(클론된 음성 모델)을 **최대 10개**로 제한합니다. 테스트 또는 운영 중 Voice Slot이 가득 차면 새로운 음성 클론이 불가능해지는 문제가 발생했습니다.

### 해결하려는 문제

- Voice Slot 제한(10개)으로 인한 음성 클론 실패
- 테스트 후 생성된 Voice가 삭제되지 않아 Slot 누적
- Voice 목록 조회/삭제 관리 기능 부재

### 발생한 에러

```
보이스 클론 API 에러 - status_code: 1039, status_msg: "voice slot is full"
```

## Decision

### 구현 방식

1. **Voice Slot 관리 API 추가**: 목록 조회 및 전체 삭제 엔드포인트
2. **테스트 후 자동 정리**: 테스트 메서드에서 생성된 Voice를 finally 블록에서 자동 삭제
3. **운영 플로우 개선**: `processVoiceCloning`에서 사용 후 즉시 삭제

### Minimax Voice Management API

| 기능 | Endpoint | Method | 필수 파라미터 |
|------|----------|--------|---------------|
| 목록 조회 | `/v1/get_voice` | POST | `voice_type` |
| 삭제 | `/v1/delete_voice` | POST | `voice_id`, `voice_type` |

**voice_type 값:**
- `system`: 시스템 음성
- `voice_cloning`: 클론된 음성
- `voice_generation`: 생성된 음성
- `all`: 모든 유형

### 내부 API 명세

**1. Voice Slot 목록 조회**

```
GET /api/v1/avatars/voices/slots
```

**Response:**
```json
{
  "status": 200,
  "message": "Voice Slot 목록 조회 완료 (3개)",
  "data": [
    {
      "voice_id": "voice_1770205918582_e25ad62c",
      "description": [],
      "voice_name": "",
      "created_time": "2026-02-04"
    }
  ]
}
```

**2. Voice Slot 전체 삭제**

```
DELETE /api/v1/avatars/voices/slots
```

**Response:**
```json
{
  "status": 200,
  "message": "Voice Slot 전체 삭제 완료 (10개)",
  "data": 10
}
```

### 변경/신규 파일

| 파일 | 변경 내용 |
|------|-----------|
| `VoiceService.java` | `listAllVoices()`, `deleteAllVoices()` 메서드 추가 |
| `VoiceService.java` | `deleteVoiceModel()`에 `voice_type` 파라미터 추가 |
| `VoiceService.java` | `testVoiceCloneLatency()`, `testVoiceCloneParallel()`에 finally 블록 추가 |
| `VoiceController.java` | `GET /voices/slots`, `DELETE /voices/slots` 엔드포인트 추가 |

### 핵심 코드 설명

**1. Voice 목록 조회 (Minimax API)**

```java
public List<Map<String, Object>> listAllVoices() {
    Map<String, Object> requestBody = Map.of("voice_type", "voice_cloning");

    Map<String, Object> response = minimaxWebClient.post()
        .uri("/v1/get_voice")
        .contentType(MediaType.APPLICATION_JSON)
        .bodyValue(requestBody)
        .retrieve()
        .bodyToMono(Map.class)
        .block();

    List<Map<String, Object>> voices = (List<Map<String, Object>>)response.get("voice_cloning");
    return voices != null ? voices : List.of();
}
```

**2. Voice 삭제 (voice_type 필수!)**

```java
private void deleteVoiceModel(String voiceId) {
    // voice_type은 필수 파라미터! 없으면 삭제되지 않음
    Map<String, Object> requestBody = Map.of(
        "voice_id", voiceId,
        "voice_type", "voice_cloning"
    );

    minimaxWebClient.post()
        .uri("/v1/delete_voice")
        .contentType(MediaType.APPLICATION_JSON)
        .bodyValue(requestBody)
        .retrieve()
        .bodyToMono(Map.class)
        .block();
}
```

**3. 테스트 후 자동 정리 (finally 블록)**

```java
public List<VoiceCloneResult> testVoiceCloneParallel(UUID avatarId, List<String> texts) {
    List<String> voiceIds = new ArrayList<>();

    try {
        // voiceId 추적하면서 생성
        List<Mono<VoiceCloneResult>> monos = texts.stream()
            .map(text -> {
                String voiceId = "voice_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8);
                voiceIds.add(voiceId);  // 추적
                return requestVoiceCloneAsync(fileId, voiceId, text);
            })
            .toList();

        // 병렬 실행...
        return results;

    } finally {
        // 테스트 후 생성된 voice 삭제 (Slot 정리)
        for (String voiceId : voiceIds) {
            try {
                deleteVoiceModel(voiceId);
            } catch (Exception ex) {
                log.warn("Voice 삭제 실패: {} - {}", voiceId, ex.getMessage());
            }
        }
    }
}
```

## Why

### voice_type 파라미터가 필수인 이유

Minimax API에서 `delete_voice` 호출 시 `voice_type`이 없으면:
- API는 200 OK를 반환하지만 **실제로 삭제되지 않음**
- 로그에서 "삭제 완료"로 보이지만 목록 조회 시 그대로 남아있음

### 테스트 메서드에서 자동 삭제하는 이유

- 테스트 목적의 Voice가 Slot을 점유하면 운영에 영향
- 수동 정리 필요성 제거
- Slot 고갈 방지

### minimaxFileId를 Avatar에 저장하는 이유

```java
// Avatar 엔티티
@Column(nullable = true)
private String minimaxFileId;
```

- `file_id`(업로드된 파일)와 `voice_id`(클론된 모델)는 다름
- `voice_id`는 사용 후 삭제하지만 `file_id`는 유지
- 같은 Avatar로 재클론 시 파일 업로드 생략 가능 (약 3초 절약)

```
file_id: 업로드된 원본 음성 파일 → 재사용 가능
voice_id: 클론된 음성 모델 → 사용 후 삭제 (Slot 제한 때문)
```

## Caution

### 제한 사항

- **Voice Slot 최대**: 계정당 10개
- **voice_type 필수**: 삭제 API 호출 시 반드시 포함
- **7일 미사용 시 자동 삭제**: Minimax 정책상 7일간 TTS에 사용되지 않은 Voice는 자동 삭제됨

### 에러 코드

| status_code | 의미 |
|-------------|------|
| 0 | 성공 |
| 1039 | Voice Slot이 가득 참 |
| 2013 | 잘못된 입력 (voice_type 누락 등) |

### 운영 시 주의사항

1. **테스트 후 정리**: 테스트 API 사용 후 Slot 정리 확인
2. **모니터링**: 주기적으로 `/voices/slots` 조회하여 Slot 상태 확인
3. **긴급 정리**: Slot이 가득 차면 `DELETE /voices/slots`로 전체 삭제

## Test Plan

### 1. Voice Slot 관리 테스트

```bash
# 1. 현재 Slot 상태 확인
curl -X GET "http://localhost:8080/api/v1/avatars/voices/slots"

# 2. 전체 삭제
curl -X DELETE "http://localhost:8080/api/v1/avatars/voices/slots"

# 3. 삭제 확인 (0개여야 함)
curl -X GET "http://localhost:8080/api/v1/avatars/voices/slots"
```

### 2. 자동 정리 테스트

```bash
# 테스트 실행
curl -X POST "http://localhost:8080/api/v1/avatars/{avatarId}/voices/parallel" \
  -H "Content-Type: application/json" \
  -d '{"texts": ["테스트1", "테스트2", "테스트3"]}'

# 로그에서 확인해야 할 내용:
# - "테스트 후 Voice Slot 정리 시작 - 3개"
# - "보이스 모델 삭제 요청 완료 - voiceId: ..."
# - "테스트 후 Voice Slot 정리 완료"

# Slot 확인 (테스트로 생성된 Voice가 없어야 함)
curl -X GET "http://localhost:8080/api/v1/avatars/voices/slots"
```

### 3. 검증 항목

| 항목 | 예상 결과 |
|------|-----------|
| 목록 조회 | voice_cloning 타입만 반환 |
| 전체 삭제 | 모든 클론 Voice 삭제, 삭제 개수 반환 |
| 테스트 후 정리 | finally 블록에서 자동 삭제 |
| voice_type 누락 | 삭제되지 않음 (주의!) |

### 로그 출력 예시 (실측 데이터: 2026-02-05)

```
========================================
전체 Voice Slot 삭제 시작 - 총 10개
========================================
보이스 모델 삭제 요청 완료 - voiceId: test_voice_1770188430568
삭제 완료: test_voice_1770188430568
보이스 모델 삭제 요청 완료 - voiceId: voice_1770205918582_e25ad62c
삭제 완료: voice_1770205918582_e25ad62c
...
========================================
전체 Voice Slot 삭제 완료 - 10개 삭제됨
========================================
```
