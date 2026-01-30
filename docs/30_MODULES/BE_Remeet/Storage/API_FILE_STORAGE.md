# File Storage Module Documentation

## Background / Context
- **해결하려는 문제**: 사용자가 업로드한 이미지/영상 파일을 안전하고 확장성 있게 저장해야 함.
- **기존 구조의 한계**: 로컬 파일 시스템 저장 방식은 배포 환경(컨테이너, 다중 서버)에서 파일 영속성을 보장하기 어렵고 확장이 불가능함.
- **필요성**: 개발(`dev`) 및 운영(`prod`) 환경에서는 클라우드 객체 스토리지(GCS)를 사용하고, 로컬 개발 시에는 간편한 파일 시스템을 사용하는 유연한 구조가 필요함.

## Decision
- **구현 방식**:
  - **Spring Profiles & Conditional Property**: `app.storage.provider` 속성에 따라 `GcpFileStorageService`(GCS)와 `LocalFileStorageService`(Local) 중 하나를 선택적으로 활성화.
  - **GCS (Google Cloud Storage)**: `dev`, `prod` 환경의 메인 저장소.
    - **Public Read + UUID**: 파일을 `UUID` 기반으로 저장하고, 저장된 파일 키(객체 경로)를 반환합니다.
    - **인증**: 보안을 위해 Service Account Key(JSON)를 Base64로 인코딩하여 환경 변수(`GCP_CREDENTIALS`)로 주입.
  - **Local Storage**: `app.storage.provider=local`(또는 미설정)일 때의 기본 저장소.

---

## Configuration (설정)

### 1. 환경 변수 (GCS 필수)
| 변수명 (Variable) | 설명 (Description) | 예시 (Example) |
|----------|-------------|---------|
| `GCP_CREDENTIALS` | Base64로 인코딩된 서비스 계정 키 JSON | `ewogICJ0eXBlIjogInNlcnZpY2VfY...` |

### 2. 프로퍼티 설정 (`application.yml`)
| 속성 (Property) | 설명 (Description) | 기본값 (Default) | Dev/Prod 값 |
|----------|-------------|---------|----------------|
| `app.storage.provider` | 저장소 구현체 선택 (`local` 또는 `gcp`) | `local` | `gcp` |
| `app.storage.bucket` | GCS 버킷 이름 | `""` | `remeet-storage` |
| `app.storage.upload-dir` | 로컬 저장 경로 | `./uploads` | - |

---

## API 명세 (API Specification)

### 기본 정보 (Base Information)
- **Base URL**: `/api/v1/files`
- **인증 (Auth)**: `permitAll` (현재 기준)
- **응답 형식**:
  - 업로드: `text/plain` (저장된 파일 키)
  - 서빙: 바이너리(Resource) 응답으로 JSON Wrapper 미적용

### 1) 파일 업로드 (Upload File)
- **HTTP 메서드**: `POST`
- **URL**: `/api/v1/files`
- **Content-Type**: `multipart/form-data`
- **파라미터 (Parameters)**:
  - `file`: (필수) 업로드할 파일 (`MultipartFile`)
  - `dir`: (선택) 하위 디렉토리 명 (예: `backgrounds`)

#### 응답 (Response 200 OK)
- **Content-Type**: `text/plain`
- **Body**: 저장된 파일 키(상대 경로)
  - 예: `backgrounds/550e8400-e29b...jpg`
  - **클라이언트 처리**: `GET /api/v1/files/{storedPath}` 형태로 접근하여 사용
    - 예: `GET /api/v1/files/backgrounds/550e8400-e29b...jpg`

#### 에러 응답 (Error Responses)
- `400`:
  - `FILE_EMPTY`: 빈 파일 업로드
  - `INVALID_FILE_TYPE`: 허용되지 않는 Content-Type/확장자
  - `FILE_SIZE_EXCEEDED`: 파일 크기 초과
- `500`:
  - `FILE_UPLOAD_FAILED`: 저장 실패

### 2) 파일 서빙 (Serve File)
- **HTTP 메서드**: `GET`
- **URL**: `/api/v1/files/**`
- **설명**: 저장된 파일 키(상대 경로)로 파일을 서빙합니다.

---

## 주의사항 및 참고 (Caution & Notes)
- **GCS 권한 (Permission)**: GCS 버킷은 `allUsers`에게 `Storage Object Viewer` 권한이 부여되어 있어야 외부에서 이미지 접근이 가능합니다.
- **프론트엔드 처리 (Frontend Handling)**: 업로드 응답은 파일 키(상대 경로)이므로, `/api/v1/files/{storedPath}` 형태로 조합하여 사용합니다.
