# 최종 결과물 및 타임랩스

Endpoint URI: /rooms/{roomCode}/complete/*, /rooms/{roomCode}/result/*
Method: POST, GET


# **최종 결과물 API**

---

## **1. 최종 이미지 업로드**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/complete/image` |
| **Method** | `POST` |
| **Content-Type** | `multipart/form-data` |

### **공통 헤더(@RequestHeader)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| Authorization | String | 필수 | Access Token |

### **경로 매개변수 (@PathVariable)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| roomCode | String | 필수 | 방 입장 코드 (6자리) |

### **요청 본문 (multipart/form-data)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| finalImage | MultipartFile | 필수 | 꾸미기 완료된 최종 이미지 파일 |

### **응답 예시**

```json
{
  "status": 201,
  "message": "최종 이미지가 업로드되었습니다.",
  "data": {
    "resultId": "550e8400-e29b-41d4-a716-446655440001",
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "memberId": "550e8400-e29b-41d4-a716-446655440003",
    "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440001.jpg",
    "timelapseUrl": null,
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

### **동작 방식**

- **모든 참가자가 각자 업로드할 수 있습니다**
- 참가자별로 하나의 결과물이 저장됩니다 (roomId + memberId 기준)
- 같은 참가자가 다시 업로드하면 기존 이미지가 갱신됩니다
- 방 참가자가 아닌 경우 403 에러가 발생합니다

### **예외 상황 예시**

인증이 필요할 때 (401)

```json
{
  "status": 401,
  "message": "로그인이 필요한 서비스입니다.",
  "errors": []
}

```

방 참가자가 아닐 때 (403)

```json
{
  "status": 403,
  "message": "접근 권한이 없습니다.",
  "errors": []
}

```

방을 찾을 수 없을 때 (404)

```json
{
  "status": 404,
  "message": "존재하지 않는 방입니다.",
  "errors": []
}

```

---

## **2. 타임랩스 업로드**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/complete/timelapse` |
| **Method** | `POST` |
| **Content-Type** | `multipart/form-data` |

### **공통 헤더(@RequestHeader)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| Authorization | String | 필수 | Access Token |

### **경로 매개변수 (@PathVariable)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| roomCode | String | 필수 | 방 입장 코드 (6자리) |

### **요청 본문 (multipart/form-data)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| timelapse | MultipartFile | 필수 | 촬영 과정 타임랩스 동영상 파일 |

### **응답 예시**

```json
{
  "status": 201,
  "message": "타임랩스가 업로드되었습니다.",
  "data": {
    "resultId": "550e8400-e29b-41d4-a716-446655440001",
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "memberId": "550e8400-e29b-41d4-a716-446655440099",
    "finalImageUrl": null,
    "timelapseUrl": "https://storage.googleapis.com/remeet-storage/timelapse/550e8400-e29b-41d4-a716-446655440001.mp4",
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

### **동작 방식**

- **방장만 업로드할 수 있습니다**
- 방장의 ShootResult 레코드에 타임랩스가 저장됩니다
- 최종 이미지보다 먼저 업로드해도 됩니다

### **예외 상황 예시**

인증이 필요할 때 (401)

```json
{
  "status": 401,
  "message": "로그인이 필요한 서비스입니다.",
  "errors": []
}

```

방장이 아닐 때 (403)

```json
{
  "status": 403,
  "message": "접근 권한이 없습니다.",
  "errors": []
}

```

방을 찾을 수 없을 때 (404)

```json
{
  "status": 404,
  "message": "존재하지 않는 방입니다.",
  "errors": []
}

```

---

## **3. 최종 결과물 조회 (전체 참가자)**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/result` |
| **Method** | `GET` |

### **공통 헤더(@RequestHeader)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| Authorization | String | 선택 | Access Token |

### **경로 매개변수 (@PathVariable)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| roomCode | String | 필수 | 방 입장 코드 (6자리) |

### **응답 예시**

```json
{
  "status": 200,
  "message": "최종 결과물을 조회했습니다.",
  "data": {
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "timelapseUrl": "https://storage.googleapis.com/remeet-storage/timelapse/550e8400-e29b-41d4-a716-446655440001.mp4",
    "participants": [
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
        "roomId": "550e8400-e29b-41d4-a716-446655440002",
        "memberId": "550e8400-e29b-41d4-a716-446655440004",
        "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440010.jpg",
        "timelapseUrl": null,
        "createdAt": "2026-02-01T10:41:00"
      }
    ]
  }
}

```

참가자가 아직 업로드하지 않은 경우

```json
{
  "status": 200,
  "message": "최종 결과물을 조회했습니다.",
  "data": {
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "timelapseUrl": null,
    "participants": []
  }
}

```

### **동작 방식**

- 해당 방의 **모든 참가자** 결과물을 리스트로 반환합니다
- `timelapseUrl`은 방장의 레코드에서 추출하여 최상위에 배치됩니다
- **모든 참가자가 조회할 수 있습니다**

### **예외 상황 예시**

방을 찾을 수 없을 때 (404)

```json
{
  "status": 404,
  "message": "존재하지 않는 방입니다.",
  "errors": []
}

```

---

## **4. 내 최종 결과물 조회**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/result/me` |
| **Method** | `GET` |

### **공통 헤더(@RequestHeader)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| Authorization | String | 필수 | Access Token |

### **경로 매개변수 (@PathVariable)**

| **이름** | **유형** | **필수/선택** | **설명** |
| --- | --- | --- | --- |
| roomCode | String | 필수 | 방 입장 코드 (6자리) |

### **응답 예시**

```json
{
  "status": 200,
  "message": "내 결과물을 조회했습니다.",
  "data": {
    "resultId": "550e8400-e29b-41d4-a716-446655440001",
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "memberId": "550e8400-e29b-41d4-a716-446655440003",
    "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440001.jpg",
    "timelapseUrl": null,
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

결과물이 없을 때

```json
{
  "status": 200,
  "message": "내 결과물을 조회했습니다.",
  "data": null
}

```

### **동작 방식**

- 토큰에서 추출한 본인의 결과물만 반환합니다
- 업로드한 결과물이 없으면 `data`가 `null`입니다

### **예외 상황 예시**

방을 찾을 수 없을 때 (404)

```json
{
  "status": 404,
  "message": "존재하지 않는 방입니다.",
  "errors": []
}

```

---

## **플로우**

```
1. 꾸미기 완료 후 (각 참가자가 개별적으로)
   └─> POST /rooms/{roomCode}/complete/image (최종 이미지)

2. 방장만 타임랩스 업로드
   └─> POST /rooms/{roomCode}/complete/timelapse (타임랩스)

3. 결과 조회
   └─> GET /rooms/{roomCode}/result (전체 참가자 결과 + 타임랩스)
   └─> GET /rooms/{roomCode}/result/me (내 결과만)
```

---

## **응답 필드 설명**

### ShootResultResponse (참가자 개별 결과)

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| resultId | UUID | 최종 결과물 ID |
| roomId | UUID | 촬영이 진행된 방 ID |
| memberId | UUID | 업로드한 참가자 ID |
| finalImageUrl | String | 최종 이미지 URL (null 가능) |
| timelapseUrl | String | 타임랩스 URL (방장 레코드에만 값 존재, null 가능) |
| createdAt | LocalDateTime | 생성 시간 |

### RoomShootResultResponse (방 전체 결과)

| **필드** | **유형** | **설명** |
| --- | --- | --- |
| roomId | UUID | 방 ID |
| timelapseUrl | String | 타임랩스 URL (방장 레코드에서 추출, null 가능) |
| participants | List\<ShootResultResponse\> | 전체 참가자 결과물 리스트 |

---
