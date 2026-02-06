# Minimax 음성 클론 레이턴시 테스트 구현

## Background / Context

Remeet 프로젝트에서 AI 동반자의 음성 클론 기능을 구현하기 위해 외부 AI API(Minimax)를 연동해야 합니다. 실제 서비스 적용 전, API 호출의 각 단계별 소요 시간을 측정하여 사용자 경험에 미치는 영향을 파악할 필요가 있습니다.

### 해결하려는 문제

- Minimax API의 '음성 업로드'와 '보이스 클로닝' 과정의 실제 소요 시간 파악
- 각 단계별 병목 구간 식별 (파일 다운로드, 업로드, 클론 생성)
- DB 저장 없이 로그로만 결과를 출력하여 테스트 환경 간소화

### 기존 구조

- `WebClientConfig`에 FastAPI, Gemini용 WebClient만 존재
- Voice 모듈은 빈 상태로 존재

## Decision

### 구현 방식

1. **WebClientConfig에 minimaxWebClient 빈 추가**
   - `@Qualifier("minimaxWebClient")`로 주입
   - Authorization 헤더에 Bearer 토큰 자동 설정
   - 10MB 버퍼 크기 설정 (음성 파일 처리)

2. **VoiceService에 레이턴시 테스트 로직 구현**
   - `testVoiceCloneLatency(UUID avatarId)` 메서드
   - `StopWatch`를 사용한 각 단계별 시간 측정
   - Slf4j 로그로 결과 출력

### 처리 플로우

```
1. Avatar 조회 (DB)
   ↓
2. FileStorageService.getFullUrl() → 음성 파일 URL 획득
   ↓
3. WebClient로 파일 다운로드 (byte[])
   ↓
4. [API 1] POST /v1/files/upload → file_id 획득
   ↓
5. [API 2] POST /v1/voice_clone → demo_audio URL 획득
```

### 주요 기술적 결정

- **ByteArrayResource 오버라이드**: `getFilename()` 메서드를 오버라이드하여 multipart 전송 시 파일명 누락 에러 방지
- **MultipartBodyBuilder 사용**: WebClient의 multipart/form-data 전송을 위해 사용
- **동기식 처리 (block())**: 레이턴시 측정의 정확성을 위해 동기식으로 처리

### 변경/신규 파일

| 파일 | 변경 내용 |
|------|-----------|
| `common/config/WebClientConfig.java` | `minimaxWebClient` 빈 추가 |
| `module/voice/application/VoiceService.java` | 레이턴시 테스트 로직 구현 |
| `application-dev.yml` | `minimax.base-url` 설정 추가 |

### API 연동 상세

**[API 1] 파일 업로드**
- Endpoint: `POST /v1/files/upload`
- Content-Type: `multipart/form-data`
- Body: `purpose=voice_clone`, `file=(binary)`
- Response: `{ "file_id": 123456789 }`

**[API 2] 보이스 클론**
- Endpoint: `POST /v1/voice_clone`
- Content-Type: `application/json`
- Body: `{ "file_id", "voice_id", "model": "speech-01-turbo", "text" }`
- Response: `{ "demo_audio": "https://..." }`

## Why

### WebClient 선택 이유

- 프로젝트에서 이미 WebClient를 표준 HTTP 클라이언트로 사용 중
- `IMPLEMENTATION_WEBCLIENT_CONFIG.md` 가이드와 일관성 유지
- 비동기/동기 모두 지원하여 향후 확장 용이

### StopWatch 사용 이유

- Spring에서 제공하는 표준 시간 측정 유틸리티
- `prettyPrint()` 메서드로 깔끔한 결과 출력 가능
- 여러 태스크를 순차적으로 측정 가능

## Caution

- **MINIMAX_API_KEY**: `.env` 파일에 설정되어 있어야 함
- **voicePath 필수**: 테스트할 Avatar에 `voicePath`가 설정되어 있어야 함
- **동기 처리**: `block()` 사용으로 호출 스레드가 블로킹됨 (실서비스에서는 비동기 처리 권장)
- **버퍼 크기**: 10MB로 설정되어 있어 대용량 파일은 처리 불가

## Test Plan

1. DB에 voicePath가 설정된 Avatar 데이터 준비
2. `VoiceService.testVoiceCloneLatency(avatarId)` 호출
3. 로그에서 각 단계별 소요 시간 확인:
   - 1단계: Avatar 조회
   - 2단계: URL 조회
   - 3단계: 파일 다운로드
   - 4단계: Minimax 파일 업로드
   - 5단계: Minimax 보이스 클론
   - 총 소요 시간

### 예상 로그 출력

```
========================================
Minimax 음성 클론 레이턴시 테스트 시작
========================================
[1단계] Avatar 조회 완료 - voicePath: avatars/voices/xxx.mp3
[1단계] 소요 시간: 15ms
[2단계] 파일 URL 조회 완료 - URL: https://...
[2단계] 소요 시간: 1ms
[3단계] 파일 다운로드 완료 - 크기: 102400 bytes, 파일명: xxx.mp3
[3단계] 소요 시간: 200ms
[4단계] Minimax 파일 업로드 완료 - file_id: 123456789
[4단계] 소요 시간: 1500ms
[5단계] 보이스 클론 완료 - demo_audio: https://...
[5단계] 소요 시간: 3000ms
========================================
레이턴시 테스트 결과 요약
========================================
StopWatch '단계별 측정': running time = xxx ms
---------------------------------------------
ns         %     Task name
---------------------------------------------
...
----------------------------------------
총 소요 시간: 4716ms
========================================
```

### 실제 로그 출력

```
========================================
Minimax 음성 클론 레이턴시 테스트 시작
========================================
[1단계] Avatar 조회 완료 - voicePath: avatars/voices/xxx.mp3
[1단계] 소요 시간: 5ms
[2단계] 파일 URL 조회 완료 - URL: https://...
[2단계] 소요 시간: 0ms
[3단계] 파일 다운로드 완료 - 크기: 368685 bytes, 파일명: xxx.mp3
[3단계] 소요 시간: 199ms
[4단계] Minimax 파일 업로드 완료 - file_id: 123456789
[4단계] 소요 시간: 3262ms
[5단계] 보이스 클론 완료 - demo_audio: https://...
[5단계] 소요 시간: 5791ms
========================================
레이턴시 테스트 결과 요약
========================================
StopWatch '단계별 측정': running time = 9261 ms
---------------------------------------------
ns         %     Task name
---------------------------------------------
005000000  000%  1. Avatar 조회
000000000  000%  2. URL 조회
199000000  002%  3. 파일 다운로드
3262000000 035%  4. Minimax 파일 업로드
5791000000 063%  5. Minimax 보이스 클론
----------------------------------------
총 소요 시간: 9261ms
========================================
```

### 분석 결과

| 단계 | 소요 시간 | 비율 | 비고 |
|------|-----------|------|------|
| 1. Avatar 조회 | 5ms | 0% | DB 조회 |
| 2. URL 조회 | 0ms | 0% | 메모리 연산 |
| 3. 파일 다운로드 | 199ms | 2% | 368,685 bytes |
| 4. Minimax 파일 업로드 | 3,262ms | 35% | **병목 구간 1** |
| 5. Minimax 보이스 클론 | 5,791ms | 63% | **병목 구간 2** |
| **총계** | **9,261ms** | 100% | ~9.2초 |

### 결론

- **전체 소요 시간의 98%가 Minimax API 호출**에서 발생
- 파일 업로드(35%)와 보이스 클론(63%)이 주요 병목 구간
- 내부 처리(Avatar 조회, URL 조회, 파일 다운로드)는 전체의 2%에 불과
- 병렬 처리 구현 시 보이스 클론 단계만 병렬화해도 효과적