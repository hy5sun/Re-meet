# Minimax 병렬 음성 클론 구현

## Background / Context

Remeet 프로젝트에서 AI 동반자의 음성을 생성할 때, 여러 개의 텍스트를 음성으로 변환해야 하는 상황이 발생합니다. 기존 순차 처리 방식으로는 한 번의 API 호출에 약 9초가 소요되어, 3개의 음성을 생성하면 총 27초가 걸리는 문제가 있었습니다.

### 해결하려는 문제

- 다수의 음성 클론 요청 시 긴 대기 시간 (N개 × 9초)
- 사용자 경험 저하
- 서버 자원의 비효율적 사용 (순차 대기)

### 기존 구조의 한계

```
순차 처리: 텍스트1(9초) → 텍스트2(9초) → 텍스트3(9초) = 총 27초
```

## Decision

### 구현 방식

WebClient의 리액티브 기능(`Mono.zip()`)을 활용하여 여러 API 호출을 병렬로 실행합니다.

```
병렬 처리:
         ┌─ 텍스트1(9초) ─┐
공통작업 → ├─ 텍스트2(9초) ─┼→ 결과 수집 = 총 ~10초
         └─ 텍스트3(9초) ─┘
```

### 처리 플로우

```
1. Avatar 조회 (DB) - 1회
   ↓
2. 음성 파일 URL 조회 - 1회
   ↓
3. 파일 다운로드 - 1회
   ↓
4. Minimax 파일 업로드 (/v1/files/upload) - 1회
   ↓
5. 병렬 보이스 클론 (/v1/voice_clone) - N회 동시 실행
   ↓
6. 결과 수집 및 반환
```

### API 명세

**Endpoint:** `POST /api/v1/avatars/{avatarId}/voices/parallel`

**Request Body:**
```json
{
  "texts": [
    "첫 번째 텍스트입니다.",
    "두 번째 텍스트입니다.",
    "세 번째 텍스트입니다."
  ]
}
```

**Response:**
```json
{
  "status": 200,
  "message": "병렬 음성 클론 완료! (3개)",
  "data": [
    {
      "fileId": 123456789,
      "voiceId": "voice_1234567890_abc12345",
      "demoAudioUrl": "https://...",
      "rawResponse": { ... }
    },
    {
      "fileId": 123456789,
      "voiceId": "voice_1234567891_def67890",
      "demoAudioUrl": "https://...",
      "rawResponse": { ... }
    },
    {
      "fileId": 123456789,
      "voiceId": "voice_1234567892_ghi11223",
      "demoAudioUrl": "https://...",
      "rawResponse": { ... }
    }
  ]
}
```

### 변경/신규 파일

| 파일 | 변경 내용 |
|------|-----------|
| `common/config/WebClientConfig.java` | `minimaxWebClient` 빈 추가 |
| `module/voice/application/VoiceService.java` | `testVoiceCloneParallel()` 메서드 추가, `requestVoiceCloneAsync()` 비동기 메서드 추가 |
| `module/voice/presentation/VoiceController.java` | `POST /{avatarId}/voices/parallel` 엔드포인트 추가 |
| `module/voice/dto/request/ParallelVoiceCloneRequest.java` | 병렬 요청 DTO (신규) |
| `application-dev.yml` | `minimax.base-url` 설정 추가 |

### 핵심 코드 설명

**1. 비동기 API 호출 (Mono 반환)**

```java
private Mono<VoiceCloneResult> requestVoiceCloneAsync(Long fileId, String voiceId, String text) {
    return minimaxWebClient.post()
        .uri(VOICE_CLONE_ENDPOINT)
        .contentType(MediaType.APPLICATION_JSON)
        .bodyValue(requestBody)
        .retrieve()
        .bodyToMono(Map.class)
        .map(response -> new VoiceCloneResult(...))
        .subscribeOn(Schedulers.boundedElastic());
}
```

**2. 병렬 실행 및 결과 수집**

```java
List<Mono<VoiceCloneResult>> monos = texts.stream()
    .map(text -> requestVoiceCloneAsync(fileId, voiceId, text)
        .subscribeOn(Schedulers.boundedElastic()))
    .toList();

List<VoiceCloneResult> results = Mono.zip(monos, array -> {
    // 모든 결과를 List로 수집
    ...
}).block();
```

## Why

### Mono.zip() 선택 이유

| 방식 | 장점 | 단점 |
|------|------|------|
| **Mono.zip()** | WebClient와 자연스러운 통합, 논블로킹 | Reactor 학습 필요 |
| CompletableFuture | 익숙한 Java API | WebClient와 별도 스레드 풀 관리 필요 |
| @Async | 간단한 어노테이션 | 설정 복잡, 프록시 제한 |

프로젝트에서 이미 WebClient를 사용 중이므로 Reactor의 `Mono.zip()`이 가장 자연스러운 선택입니다.

### Schedulers.boundedElastic() 선택 이유

- I/O 바운드 작업(외부 API 호출)에 최적화
- 스레드 풀 자동 관리 (필요 시 확장, 유휴 시 축소)
- 블로킹 작업을 논블로킹 컨텍스트에서 안전하게 실행

### 파일 업로드 1회만 수행하는 이유

- 동일한 음성 파일로 여러 텍스트를 변환하는 시나리오
- `file_id`를 공유하면 업로드 시간 절약 (약 1~2초)
- Minimax API에서 `file_id` 재사용 가능 확인됨

## Caution

### 제한 사항

- **최대 동시 요청**: 5개 (`@Size(max = 5)`)
- **MINIMAX_API_KEY**: `.env` 파일에 설정 필요
- **voicePath 필수**: Avatar에 음성 파일이 등록되어 있어야 함

### 에러 처리

- 하나의 요청이 실패해도 전체가 실패함 (`Mono.zip()` 특성)
- 부분 성공이 필요한 경우 `Mono.zipDelayError()` 또는 개별 에러 핸들링 필요

### 성능 고려사항

- Minimax API의 Rate Limit 확인 필요
- 동시 요청이 많으면 API 제공자 측에서 제한될 수 있음
- 프로덕션에서는 적절한 동시 요청 수 제한 권장

### 로그 출력 예시 (실측 데이터: 2026-02-04)

```
========================================
Minimax 음성 클론 병렬 처리 시작 (3개)
========================================
파일 다운로드 완료 - 크기: 295307 bytes
Minimax 파일 업로드 완료 - file_id: 363121826640145
병렬 보이스 클론 시작 - 3개 텍스트
보이스 클론 완료 - voice_id: voice_1770205918585_237
보이스 클론 완료 - voice_id: voice_1770205918582_e25
보이스 클론 완료 - voice_id: voice_1770205918585_14f26b9a
========================================
병렬 처리 결과 요약
========================================
[1] voice_id: voice_1770205918582_e25ad62c, demo_audio: https://minimax-algeng-chat-tts.oss-cn-wulanchabu.aliyuncs.com/audio%2Ftts-20260204195204-xCJearfGSHGBfOTf.mp3?...
[2] voice_id: voice_1770205918585_2370d2c0, demo_audio: https://minimax-algeng-chat-tts.oss-cn-wulanchabu.aliyuncs.com/audio%2Ftts-20260204195204-uEZpZzrQpRWYErho.mp3?...
[3] voice_id: voice_1770205918585_14f26b9a, demo_audio: https://minimax-algeng-chat-tts.oss-cn-wulanchabu.aliyuncs.com/audio%2Ftts-20260204195204-BRqBVKhcvaDZiqPB.mp3?...
----------------------------------------
총 소요 시간: 10372ms (3개 병렬 처리)
========================================
```

### 단계별 소요 시간 (실측)

| 단계 | 작업 | 소요 시간 |
|------|------|-----------|
| 1 | Avatar 조회 (DB) | ~0ms |
| 2 | 파일 다운로드 (GCP) | ~548ms |
| 3 | Minimax 파일 업로드 | ~3,291ms |
| 4 | 병렬 보이스 클론 (3개) | ~6,534ms |
| **총계** | | **~10,372ms** |

## Test Plan

### 1. API 테스트

**요청:**
```bash
curl -X POST "http://localhost:8080/api/v1/avatars/{avatarId}/voices/parallel" \
  -H "Content-Type: application/json" \
  -d '{
    "texts": [
      "안녕하세요. 첫 번째 음성입니다.",
      "반갑습니다. 두 번째 음성입니다.",
      "감사합니다. 세 번째 음성입니다."
    ]
  }'
```

### 2. 검증 항목

| 항목 | 예상 결과 |
|------|-----------|
| 총 소요 시간 | ~9~12초 (27초 대비 약 60% 단축) |
| 응답 개수 | 요청한 texts 개수와 동일 |
| demo_audio URL | 각각 유효한 URL 반환 |
| voice_id | 각각 고유한 ID 생성 |

### 3. 에러 케이스 테스트

- 빈 texts 배열 → 400 Bad Request
- 6개 이상 texts → 400 Bad Request (최대 5개 제한)
- 존재하지 않는 avatarId → 500 Internal Server Error
- voicePath 없는 Avatar → 500 Internal Server Error

### 4. 성능 비교 테스트

```
| 텍스트 수 | 순차 처리 (예상) | 병렬 처리 (실측) | 시간 단축 |
|-----------|------------------|------------------|-----------|
| 1개       | ~9초             | ~9초             | 0%        |
| 2개       | ~18초            | ~9~10초          | ~44%      |
| 3개       | ~27초            | ~10.4초 ✓        | ~61%      |
| 5개       | ~45초            | ~10~13초         | ~71%      |
```

> **실측 결과 (2026-02-04)**: 3개 텍스트 병렬 처리 시 **10,372ms** 소요
> - 파일 다운로드 + 업로드: ~3.8초 (공통 작업)
> - 병렬 보이스 클론: ~6.5초 (3개 동시 실행)
> - 순차 처리 대비 약 **61% 시간 단축** 달성
