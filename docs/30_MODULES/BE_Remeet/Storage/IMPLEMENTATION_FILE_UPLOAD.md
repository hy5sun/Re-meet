# 파일 업로드/서빙 구현 (스토리지 추상화 + Local/GCS)

## Background / Context

프로젝트에서 배경 이미지, 촬영 결과물, 아바타/영상 등 멀티미디어 파일을 저장하고 다시 제공(serve)해야 하는 요구가 있습니다.
하지만 운영 환경용 스토리지(S3 등) 연동은 인프라/권한/배포 전략과 결합되어 있어, 개발 단계에서 빠르게 검증 가능한 **로컬 파일 스토리지 기반 업로드/서빙 API**가 필요했습니다.

또한 파일 업로드는 보안/안정성 이슈(경로 조작, 과도한 파일 크기, 허용되지 않는 MIME type 등)가 크기 때문에, 최소한의 검증과 예외 체계를 함께 도입해야 했습니다.

## Decision

`app.storage.provider` 설정에 따라 Local/GCS 중 하나를 선택적으로 활성화하는 파일 업로드/서빙 기능을 추가했습니다.

- 스토리지 추상화: `FileStorageService` 인터페이스로 저장/삭제/리소스 로드를 분리
- 구현체
  - `LocalFileStorageService`: `app.storage.provider=local` (또는 미설정)일 때 활성화
  - `GcpFileStorageService`: `app.storage.provider=gcp`일 때 활성화
- 저장 정책
  - 업로드 파일은 UUID 파일명으로 저장
  - `dir` 파라미터로 하위 디렉토리 지정 가능(앞/뒤 슬래시 트리밍)
  - 파일 경로는 root(uploadDir) 밖으로 벗어나면 차단
- 검증 정책: `FileValidationService`에서 파일 비어있음/최대 용량/MIME type/확장자 검증
- API
  - `POST /api/v1/files`: 파일 업로드, 저장된 **파일 키(상대 경로)**(예: `backgrounds/uuid.jpg`) 반환
  - `GET /api/v1/files/**`: 파일 키로 파일 서빙, `Content-Disposition: inline`
- 예외/에러코드
  - 파일 관련 `ErrorCode` 추가/정리(`FILE_EMPTY`, `INVALID_FILE_TYPE`, `FILE_SIZE_EXCEEDED`)
  - `MaxUploadSizeExceededException` 매핑(`FILE_SIZE_EXCEEDED`)
- 설정
  - `app.storage` 설정 추가(업로드 경로, 파일 크기 제한, provider, base url, bucket)
- 개발 편의
  - `backend/src/main/resources/static/test_upload.html` 업로드 수동 테스트 페이지 추가

### 변경 파일

| 파일 | 변경 내용 |
|---|---|
| `backend/src/main/java/com/comment/webcut/common/storage/FileController.java` | 파일 업로드/서빙 Controller |
| `backend/src/main/java/com/comment/webcut/common/storage/FileControllerDocs.java` | Swagger 문서용 인터페이스 |
| `backend/src/main/java/com/comment/webcut/common/storage/FileStorageService.java` | 스토리지 인터페이스 정의 |
| `backend/src/main/java/com/comment/webcut/common/storage/LocalFileStorageService.java` | 로컬 파일 저장/삭제/서빙 구현 |
| `backend/src/main/java/com/comment/webcut/common/storage/GcpFileStorageService.java` | GCS 파일 저장/삭제/서빙 구현 |
| `backend/src/main/java/com/comment/webcut/common/storage/FileValidationService.java` | 파일 검증(용량/MIME/확장자) |
| `backend/src/main/java/com/comment/webcut/common/storage/FileStorageProperties.java` | `app.storage` 설정 바인딩 record |
| `backend/src/main/java/com/comment/webcut/common/storage/StorageConfig.java` | `@EnableConfigurationProperties` 등록 |
| `backend/src/main/java/com/comment/webcut/common/exception/value/ErrorCode.java` | 파일 관련 에러코드 추가 |
| `backend/src/main/java/com/comment/webcut/common/exception/handler/GlobalExceptionHandler.java` | 업로드 용량 초과 예외 처리 추가 |
| `backend/src/main/java/com/comment/webcut/common/auth/config/SecurityConfig.java` | `/api/v1/files/**`, `/test_upload.html` 허용 |
| `backend/src/main/resources/application-dev.yml` | `app.storage` 기본값 추가 |
| `backend/src/test/resources/application-test.yml` | 테스트용 `app.storage` 추가 |
| `backend/src/test/java/com/comment/webcut/common/storage/*Test.java` | 스토리지/검증/서빙 테스트 추가 |
| `backend/src/main/resources/static/test_upload.html` | 업로드 수동 테스트 페이지 추가 |
| `backend/.gitignore` | `uploads/` 무시 규칙 추가 |

## Why

- 운영 스토리지 연동 전에도 FE/BE가 파일 업로드 플로우를 즉시 검증할 수 있습니다.
- 스토리지 인터페이스를 통해 운영 환경(S3, GCS 등)로의 교체 비용을 낮춥니다.
- 최소한의 검증/예외 체계를 함께 두어 개발 환경에서도 위험한 입력을 방지합니다.

## Caution

- 저장소는 `app.storage.provider`에 의해 결정됩니다. (미설정 시 `local`이 기본값이므로 운영 환경에서 미설정 상태로 배포되지 않도록 주의)
- MIME type은 클라이언트가 선언하는 값이므로 100% 신뢰할 수 없습니다(확장자 검증을 추가했지만 완전한 보안은 아닙니다).
- 저장 경로는 파일 키(상대 경로) 문자열을 반환하며, 클라이언트에서 `/api/v1/files/{storedPath}` 형태로 조합해야 합니다.
- `Content-Disposition: inline`으로 서빙하므로 브라우저에서 직접 렌더링될 수 있습니다(보안/캐시 정책은 추후 결정 필요).
- `SecurityConfig`에서 `/api/v1/files/**` 를 `permitAll`로 열어둔 상태이므로, 운영 전 인증/인가 및 레이트 리밋 정책을 반드시 검토해야 합니다.

## Test Plan

- 단위 테스트
  - `FileValidationServiceTest`: 허용 MIME/확장자, 용량 제한, 빈 파일 케이스
  - `LocalFileStorageServiceTest`: 저장/삭제/리소스 로드, UUID 파일명, 디렉토리 생성, 샘플 이미지 저장
  - `FileControllerTest`: `GET /api/v1/files/**` 서빙 및 404 케이스
- 수동 테스트
  - 개발 서버 실행 후 `http://localhost:8080/test_upload.html`에서 파일 업로드 및 링크 접근 확인
