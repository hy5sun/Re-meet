# 마이페이지 앨범

Endpoint URI: /me/album
Method: GET


# **앨범 API**

---

## **1. 내 앨범 조회**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/me/album` |
| **Method** | `GET` |

### **공통 헤더(@RequestHeader)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| Authorization | String | 필수 | Access Token |

### **쿼리 매개변수 (@RequestParam)**

| **이름** | **유형** | **필수/선택** | **기본값** | **설명** |
| --- | --- | --- | --- | --- |
| page | int | 선택 | 1 | 페이지 번호 (1부터 시작) |
| size | int | 선택 | 10 | 페이지 크기 |

### **응답 예시**

```json
{
  "status": 200,
  "message": "앨범을 조회했습니다.",
  "data": {
    "totalCount": 25,
    "results": [
      {
        "resultId": "550e8400-e29b-41d4-a716-446655440001",
        "roomId": "550e8400-e29b-41d4-a716-446655440002",
        "memberId": "550e8400-e29b-41d4-a716-446655440003",
        "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440001.jpg",
        "timelapseUrl": "https://storage.googleapis.com/remeet-storage/timelapse/550e8400-e29b-41d4-a716-446655440001.mp4",
        "createdAt": "2026-02-01T10:40:00"
      },
      {
        "resultId": "550e8400-e29b-41d4-a716-446655440010",
        "roomId": "550e8400-e29b-41d4-a716-446655440011",
        "memberId": "550e8400-e29b-41d4-a716-446655440003",
        "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440010.jpg",
        "timelapseUrl": null,
        "createdAt": "2026-01-30T15:20:00"
      }
    ]
  }
}

```

### **동작 방식**

- 토큰에서 회원 정보를 추출하여 조회합니다
- 해당 회원이 직접 업로드한 최종 결과물을 반환합니다
- 페이지네이션을 지원합니다

### **예외 상황 예시**

인증이 필요할 때 (401)

```json
{
  "status": 401,
  "message": "로그인이 필요한 서비스입니다.",
  "errors": []
}

```

---

## **응답 필드 설명**

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| totalCount | int | 전체 결과물 수 |
| results | List | 결과물 목록 |
| resultId | UUID | 최종 결과물 ID |
| roomId | UUID | 촬영이 진행된 방 ID |
| memberId | UUID | 업로드한 참가자 ID |
| finalImageUrl | String | 최종 이미지 URL - 절대경로 (null 가능) |
| timelapseUrl | String | 타임랩스 동영상 URL - 절대경로 (null 가능) |
| createdAt | LocalDateTime | 생성 시간 |

---

## **페이지네이션**

| 파라미터 | 설명 | 예시 |
| --- | --- | --- |
| `page=1&size=10` | 첫 번째 페이지, 10개씩 | 1~10번째 결과 |
| `page=2&size=10` | 두 번째 페이지, 10개씩 | 11~20번째 결과 |
| `page=1&size=20` | 첫 번째 페이지, 20개씩 | 1~20번째 결과 |

---
