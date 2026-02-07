# 동시 요청(Concurrency) 꼬임 & 작업 큐(Job Queue)로 안정화

## 문제 현상(예시)

- 여러 사용자가 동시에 영상 생성 요청을 보내면 다음과 같은 “꼬임”이 발생한다.
  - 서로 다른 `video_id`의 결과가 뒤바뀐 것처럼 보임 (업로드/콜백이 다른 요청과 섞임)
  - 429가 연쇄적으로 발생하거나, 갑자기 cooldown이 풀린 것처럼 동일 키로 재시도됨
  - 간헐적으로 timeout/실패가 증가함

## 원인 후보 (현재 구현 기준)

### 1) RVM 워커의 응답 라우팅(job correlation) 부재

- `ai/remove_bg.py`는 단일 워커 프로세스와 단일 `_response_queue`를 사용한다.
- `run_rvm_cutout_in_worker()`가 동시에 여러 요청에서 호출되면, 각각이 `_response_queue.get()`을 대기한다.
- 워커가 넣는 응답은 `("success", output_path)` 형태로 **job_id가 없기 때문에**, 먼저 `get()`을 호출한 쪽이 “다른 요청의 응답”을 가져갈 수 있다.

즉, 워커는 순차 처리해도 “응답을 누가 가져가야 하는지”를 구분하지 못한다.

### 1-1) (로그로 관찰됨) RVM 출력이 다른 video_id와 섞여 보임

- 동시 요청 상황에서 RVM 쪽 출력이 `matte_<다른 video_id>_cropped.mp4`, `<다른 video_id>_cutout.webm`처럼 보이는 패턴이 관찰될 수 있다.
- 이 현상은 아래 두 경우가 모두 가능하다.
  - **치명적 케이스**: 실제로 job 응답이 섞여 다른 요청의 결과가 반환됨(레이스 컨디션)
  - **비치명적 케이스**: 작업은 정상인데, 여러 요청의 stdout/stderr 로그가 한 스트림으로 합쳐지면서 interleave되어 “섞여 보임”
- 따라서 “실제 결과가 섞였는지”는 output 파일명/콜백 payload까지 포함해 검증해야 한다.

### 2) 전역 APIKeyManager 상태를 요청 간에 공유 + reset 동작

- 키 cooldown은 전역(프로세스 전역) `APIKeyManager` 상태로 관리된다.
- 모델 폴백 과정에서 `reset_cooldowns()`가 호출되면, **다른 요청이 방금 rate-limit 처리한 키 cooldown까지 같이 풀릴 수 있다.**
- 결과적으로 동시 요청이 있을 때 429가 더 자주/연쇄적으로 발생할 수 있다.

### 3) 서버 프로세스/워커 수에 따른 상태 분리

- 배포에서 `uvicorn --workers N`처럼 멀티 프로세스로 띄우면,
  - 프로세스마다 `APIKeyManager` 상태가 분리된다(키 쿨다운 공유 X)
  - 프로세스마다 RVM 워커 프로세스도 별도로 뜰 수 있다(GPU/CPU 부하 증가)
- “키 풀”을 전역으로 제어해야 하는 경우, 멀티 워커는 오히려 불리할 수 있다.

### 4) BackgroundTasks에 긴 동기 작업이 섞임

- `BackgroundTasks`는 “HTTP 응답 후에 실행”되지만, 결국 같은 서비스 프로세스 리소스를 사용한다.
- 생성/ffmpeg/RVM 같은 무거운 작업이 누적되면 이벤트 루프/스레드풀/프로세스 리소스가 포화되어 실패율이 증가할 수 있다.

## 빠른 진단 체크리스트

- 배포 실행 커맨드에서 `--workers`가 몇 개인지 확인한다.
- 동시에 2개 요청을 보내서(`video_id`를 다르게) 다음을 확인한다.
  - RVM 단계 이후 결과 파일/업로드 경로가 서로 섞이는지
  - 로그에서 `video_id`별 Step 로그가 정상적으로 이어지는지(교차 발생 여부)
- 429가 많다면, 동일 시간대에 어떤 키가 얼마나 사용되었는지(마스킹 로그) 확인한다.

## 단기 완화(핫픽스) 아이디어

> 아래는 “근본 해결” 전 운영 안정화 목적의 옵션이다.

- RVM 워커 접근을 **전역 Lock**으로 직렬화한다.
  - 워커가 어차피 1개라서 처리량 차이가 작고, 응답 섞임을 즉시 차단할 수 있다.
- RVM 워커 요청/응답에 **job_id를 포함**하고, 응답이 요청과 매칭되지 않으면 즉시 실패 처리한다(조용히 꼬이지 않게).
- 모델 폴백 시 `reset_cooldowns()`를 전역으로 하지 않거나, 요청 단위로 제한한다.
- 동시 실행 수를 제한한다(예: semaphore로 “영상 생성 파이프라인”을 최대 1~K개만).
- 키 쿨다운/사용량을 프로세스 간 공유하지 못한다면, 우선 배포에서 `--workers 1`로 제한하는 것도 고려한다.

## 적용된 핫픽스 (2026-02-06)

> “꼬임”을 조용히 통과시키지 않고, 재현 시 즉시 오류로 드러나게 만드는 목적도 포함한다.

- RVM 워커 요청/응답을 **job_id로 매칭**하고, mismatch 시 즉시 실패 처리
- `run_rvm_cutout_in_worker()`를 **Lock으로 직렬화**해서 동시에 여러 요청이 큐를 소비하지 않게 함
- RVM stdout 로그에 output 파일명을 포함해(`video_id_cutout.webm`) 어떤 요청의 로그인지 구분 가능하게 함
- Spring 콜백 실패 로그에 status/body/stacktrace를 남겨 원인 파악 가능하게 함

## 검증 방법(추천)

1. 동시에 2~3개의 서로 다른 `video_id`로 `/ai/videos/generate`를 호출한다.
2. 로그에서 각 `video_id`의 Step 3(RVM) 구간이 다음을 만족하는지 확인한다.
   - `[RVM][<video_id>_cutout.webm] ...` 형태로 output이 요청 `video_id`와 일관됨
   - `RVM Worker response mismatch` 에러가 발생하지 않음
3. Spring 콜백 실패가 있다면, 실패 로그에 `status=... body=...`가 찍히는지 확인한다.

## 근본 해결: 작업 큐(Job Queue)로 분리 (권장)

### 목표

- HTTP 서버는 “요청 수신 + 큐 등록 + 상태 조회”만 담당한다.
- 무거운 작업은 별도 **Worker 프로세스**가 수행한다.
- 동시성 제어(최대 동시 작업 수), 재시도, 장애 격리를 쉽게 한다.

### 권장 구성(간단 버전)

- **Redis**: 큐/상태 저장소
- **Queue 라이브러리**: RQ(간단) 또는 Celery(기능 풍부)
- **Worker**: `process_video(video_id, ...)`를 실행하고 성공/실패 콜백을 Spring으로 전송

### 처리 흐름(권장)

1. Spring → AI 서버 `POST /ai/videos/generate`
2. AI 서버는 즉시 `job_id`를 발급하고 Redis 큐에 job enqueue
3. AI 서버는 `202 Accepted`로 즉시 반환(또는 현재처럼 `{"status":"accepted"}`)
4. Worker가 job을 가져와 파이프라인 수행
5. 성공/실패 시 Spring 콜백 호출 + 상태 저장

### 구현 옵션 A: RQ(추천: 처음이면 이걸로)

- 장점: 설정/개념이 단순함, “파이썬 함수”를 그대로 job으로 만들기 쉬움
- 단점: 고급 라우팅/크론/복잡한 워크플로는 Celery가 더 유리

필요 요소:

- Redis 실행(도커/서버)
- `rq worker` 실행(배포에 워커 프로세스 추가)
- API 서버에서 “enqueue만” 수행

운영 팁:

- 워커 동시성: GPU/키 한도에 맞게 `--with-scheduler`나 워커 프로세스 수를 제한
- 재시도: “429(일시)”만 재시도, “콘텐츠 필터”는 즉시 실패 처리 등 정책 분리

#### RQ 사용 시 필수 체크(운영)

- API 서버만 띄우면 job이 실행되지 않는다. 반드시 **RQ worker 프로세스/컨테이너**를 함께 실행해야 한다.
- 권장 환경변수(예시):
  - `RQ_ENABLED=true`
  - `REDIS_URL=redis://<host>:6379/0` (또는 `REDIS_HOST/REDIS_PORT/REDIS_DB`)
  - `RQ_QUEUE_NAME=video_generation`
  - `RQ_JOB_TIMEOUT_SECONDS=3600` (영상 생성 시간이 길면 증가)
  - `RQ_RETRY_MAX=3`
  - `RQ_RETRY_INTERVALS_SECONDS=60,300,600`

> 참고: 현재 워커는 `VeoQuotaExceededError`(모든 키 429) 같은 “재시도 가능한 실패”만 예외를 다시 raise하여 RQ retry가 동작하게 설계되어 있다.

#### 디버깅 엔드포인트(선택)

- `GET /ai/videos/{videoId}/job-status`: 특정 video_id job 상태 조회
- `GET /ai/queue/stats`: 큐 길이/실패/워커 수 간단 조회

### 구현 옵션 B: Celery(+Redis)

- 장점: 재시도/라우팅/모니터링/스케줄링이 풍부
- 단점: 러닝 커브가 큼(초기 설정이 더 복잡)

## “문제 정리” 프롬프트 템플릿(이슈/티켓/AI 질의용)

아래 템플릿을 채워서 공유하면 원인 파악이 빨라진다.

```text
문제 제목:
- (예) 동시 영상 생성 요청 시 결과(video_id) 섞임 / 429 폭증

환경:
- 배포 OS/런타임:
- AI 서버 실행 커맨드(uvicorn/gunicorn 옵션 포함):
- 워커 수(--workers):
- Redis/큐 사용 여부:
- GEMINI_API_KEYS 개수:
- VEO_MODEL_NAMES:
- API_KEY_COOLDOWN_SECONDS:

증상(정확한 관찰):
- 어떤 요청 수/동시성에서 발생하는가? (예: 2명 동시 / 5명 동시)
- 발생 빈도: (예: 10번 중 3번)
- 기대 동작 vs 실제 동작:

재현 절차:
1)
2)
3)

관련 로그(마스킹 가능):
- 각 요청의 video_id 별로 Step 로그를 포함해서 첨부
- 429 발생 시각/키 마스킹 로그

추정 원인/가설(있다면):
- (예) RVM 워커 response_queue 응답 라우팅 부재로 섞이는 것으로 의심

요구사항:
- (예) 동시 3개 요청까지는 안정적으로 처리
- (예) 429 발생 시 키/모델 폴백은 되지만 다른 요청에 영향 주지 않기
```
