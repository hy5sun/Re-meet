# 최종 결과물 및 타임랩스

Endpoint URI: /rooms/{roomCode}/complete/*
Method: POST, GET


# **최종 결과물 API**

---

## **1. 최종 이미지 업로드**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/complete/image` |
| **Method** | `POST` |
| **Content-Type** | `multipart/form-data` |

### **요청 예시**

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
    "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440001.jpg",
    "timelapseUrl": null,
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

### **동작 방식**

- **방장만 업로드할 수 있습니다**
- 방 단위로 하나의 최종 결과물이 저장됩니다
- **타임랩스보다 먼저 업로드해도 됩니다**
- 기존에 타임랩스가 먼저 업로드된 경우, 해당 레코드에 이미지가 추가됩니다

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

## **2. 타임랩스 업로드**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/complete/timelapse` |
| **Method** | `POST` |
| **Content-Type** | `multipart/form-data` |

### **요청 예시**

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
    "finalImageUrl": null,
    "timelapseUrl": "https://storage.googleapis.com/remeet-storage/timelapse/550e8400-e29b-41d4-a716-446655440001.mp4",
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

### **동작 방식**

- **방장만 업로드할 수 있습니다**
- **최종 이미지보다 먼저 업로드해도 됩니다**
- 기존에 최종 이미지가 먼저 업로드된 경우, 해당 레코드에 타임랩스가 추가됩니다
- 방 단위로 하나의 ShootResult 레코드를 공유합니다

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

## **3. 최종 결과물 조회 (방 단위)**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/result` |
| **Method** | `GET` |

### **요청 예시**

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
    "resultId": "550e8400-e29b-41d4-a716-446655440001",
    "roomId": "550e8400-e29b-41d4-a716-446655440002",
    "finalImageUrl": "https://storage.googleapis.com/remeet-storage/results/550e8400-e29b-41d4-a716-446655440001.jpg",
    "timelapseUrl": "https://storage.googleapis.com/remeet-storage/timelapse/550e8400-e29b-41d4-a716-446655440001.mp4",
    "createdAt": "2026-02-01T10:40:00"
  }
}

```

결과물이 없을 때

```json
{
  "status": 200,
  "message": "최종 결과물을 조회했습니다.",
  "data": null
}

```

### **동작 방식**

- 해당 방의 최종 결과물을 반환합니다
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

## **플로우**

```
1. 꾸미기 완료 후 (방장만, 순서 무관)
   └─> POST /rooms/{roomCode}/complete/image (최종 이미지)
   └─> POST /rooms/{roomCode}/complete/timelapse (타임랩스)

2. 서버가 응답 반환
   └─> 방장이 다른 참가자에게 이벤트 전파 (WebSocket)

3. 참가자들이 결과 조회
   └─> GET /rooms/{roomCode}/result
```

---

## **업로드 순서 유연성**

| 시나리오 | 동작 |
| --- | --- |
| 이미지 먼저 → 타임랩스 나중 | 이미지 업로드 시 새 레코드 생성, 타임랩스 업로드 시 기존 레코드 업데이트 |
| 타임랩스 먼저 → 이미지 나중 | 타임랩스 업로드 시 새 레코드 생성, 이미지 업로드 시 기존 레코드 업데이트 |
| 이미지만 업로드 | `timelapseUrl`이 `null`인 레코드 생성 |
| 타임랩스만 업로드 | `finalImageUrl`이 `null`인 레코드 생성 |

---
