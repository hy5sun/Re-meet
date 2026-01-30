# Storage Module 사용 가이드 (범용)

이 문서는 백엔드에서 **파일 업로드/검증/저장/조회**를 공통으로 처리하는 Storage 모듈(`common.storage`)의 사용 방법을 정리합니다.

## 1. 모듈이 해결하는 문제

- 컨트롤러/서비스마다 제각각인 파일 업로드 로직을 공통화
- 업로드 파일에 대한 검증(빈 파일, 용량, Content-Type 등) 표준화
- 저장소(Local, 클라우드 등) 구현을 교체 가능하도록 추상화
- DB에는 **파일의 식별자(fileKey)** 만 저장하고, 파일 제공은 별도 엔드포인트로 일원화

## 2. 제공 컴포넌트

- `FileValidationService`
  - 업로드 파일에 대한 공통 검증 수행
  - (예: empty 체크, 허용 확장자/Content-Type, 최대 용량)
- `FileStorageService`
  - 파일을 실제 저장소에 저장하고 `fileKey`를 반환
  - 저장소 구현(Local/GCS/S3 등)은 설정으로 교체 가능하도록 구성

## 3. 권장 데이터 모델링

### 3.1 DB에는 URL 대신 `fileKey` 저장 권장

- 권장 컬럼명: `imageKey`, `fileKey`, `imagePath` 등 (의미가 “저장소 키/경로”임을 드러내기)
- 비권장 컬럼명: `imageUrl` (실제 URL이 아닌 키를 저장할 가능성이 높아 혼동을 유발)

예시 `fileKey` 형태:

- `backgrounds/550e8400-e29b-41d4-a716-446655440000.jpg`

> filekey가 아니라 상대경로아님?  
> GPT: 의미만 놓고 보면 “상대경로”가 더 직관적인 경우가 많아요. 다만 보통 이 값은 진짜 파일시스템 경로라기보다 
> 저장소에서 객체를 찾기 위한 식별자”라서 fileKey(또는 objectKey, storageKey) 같은 이름을 쓰는 팀이 많습니다.

### 3.2 클라이언트에 내려주는 값(선택)

- 옵션 A: 응답에 `fileKey`만 내려준다 (클라이언트가 필요 시 조회 API 호출)
- 옵션 B: 응답에 `fileUrl`까지 내려준다 (예: `baseUrl + "/" + fileKey`)
  - `baseUrl`은 환경별(로컬/스테이징/프로덕션)로 설정값에서 관리

## 4. 사용 흐름(업로드 → 저장 → DB 저장)

1) `MultipartFile` 수신  
2) `FileValidationService.validate(file)`로 검증  
3) `FileStorageService.store(file, dir)`로 저장 후 `fileKey` 획득  
4) 도메인/업로드 엔티티에 `fileKey` 저장  
5) (선택) 응답에 `fileKey` 또는 `fileUrl` 반환

## 5. 파일 제공(조회) API 가이드

파일 제공은 다음 형태의 단일 엔드포인트로 통일하는 것을 권장합니다.

- `GET /api/v1/files/{fileKey}`
  - 예: `GET /api/v1/files/backgrounds/550e8400-e29b...jpg`

이 방식의 장점:

- 저장소가 바뀌어도 클라이언트는 동일한 API만 호출
- 권한/캐시/콘텐츠 헤더(Content-Disposition 등) 정책을 한 곳에서 관리 가능

## 6. 예시 코드

### 6.1 Controller (multipart 업로드)

```java
@PostMapping(value = "/api/v1/backgrounds/uploads", consumes = "multipart/form-data")
public Response<BackgroundUploadResponse> uploadBackground(
    @RequestParam UUID backgroundPreviewId,
    @RequestPart("image") MultipartFile image
) {
  BackgroundUploadResponse response = backgroundUploadService.upload(backgroundPreviewId, image);
  return Response.create("배경 이미지 업로드 완료", response);
}
```

### 6.2 Service (검증 → 저장 → DB 저장)

```java
@Service
@RequiredArgsConstructor
public class BackgroundUploadService {
  private final FileValidationService fileValidationService;
  private final FileStorageService fileStorageService;
  private final BackgroundUploadJpaRepository backgroundUploadJpaRepository;

  @Transactional
  public BackgroundUploadResponse upload(UUID backgroundPreviewId, MultipartFile image) {
    // 1) validate
    fileValidationService.validate(image);

    // 2) store (dir는 파일 그룹/도메인 기준 prefix로 사용)
    String fileKey = fileStorageService.store(image, "backgrounds");

    // 3) persist (DB에는 fileKey 저장 권장)
    BackgroundUpload upload = BackgroundUpload.builder()
        .backgroundPreviewId(backgroundPreviewId)
        .imageKey(fileKey)
        .build();

    BackgroundUpload saved = backgroundUploadJpaRepository.save(upload);
    return BackgroundUploadResponse.from(saved);
  }
}
```

## 7. 에러 처리 가이드

- 모듈 내부에서 발생한 검증/저장 오류는 공통 예외(`BusinessException` 등)로 변환하여 처리하는 패턴을 권장합니다.
- 권장 HTTP 상태 예시
  - `400 Bad Request`: 파일이 비었거나/형식이 잘못되었거나/용량 제한 초과
  - `500 Internal Server Error`: 저장소 업로드 실패

예시 에러 코드(프로젝트 정책에 맞게 조정):

- `FILE_EMPTY`
- `INVALID_FILE_TYPE`
- `FILE_SIZE_EXCEEDED`
- `FILE_UPLOAD_FAILED`

## 8. 주의사항 / 운영 팁

- `dir`(예: `"backgrounds"`)는 **도메인별 prefix**로 사용하고, 입력값은 화이트리스트 방식으로 제한하는 것을 권장합니다.
- 파일 접근은 외부 접근이 가능합니다. `https://storage.googleapis.com/remeet-storage/animals/50a6565c-0e6f-4b9f-84ca-39bae9fc4fcf.jpg` 이런식으로 전체 URL을 주면 클라이언트에서도 접근 가능합니다.
일관성을 위해 서버에게 업로드 후 조회할때도 서버를 경유해서 받아오는데, 느린것 같으면 이렇게 하셔도 됩니다.

## 9. 테스트 가이드

- 단위 테스트
  - `FileValidationService` 검증 케이스(빈 파일/용량 초과/허용 타입 등)
  - `FileStorageService`는 저장소 구현을 Mock/Stubbing 하거나 테스트 전용 저장소로 대체
- 통합 테스트(선택)
  - `multipart/form-data` 업로드 성공/실패
  - 저장 후 `GET /api/v1/files/{fileKey}`로 다운로드/표시 가능 여부
