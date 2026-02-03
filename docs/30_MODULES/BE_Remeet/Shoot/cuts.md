# 중간 결과물 (촬영 이미지)

Endpoint URI: /rooms/{roomCode}/cuts, /rooms/{roomCode}/cuts/enhance
Method: POST, GET

# **중간 결과물 API**

---

## **1. 중간 결과물 업로드 (원본)**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/cuts` |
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
| image | MultipartFile | 필수 | 촬영 이미지 파일 (jpg, jpeg, png, webp) |

### **응답 예시**

```json
{
  "status": 201,
  "message": "촬영 이미지가 업로드되었습니다.",
  "data": {
    "cutId": "550e8400-e29b-41d4-a716-446655440000",
    "cutIndex": 1,
    "imageUrl": "https://storage.googleapis.com/remeet-storage/cuts/550e8400-e29b-41d4-a716-446655440000.jpg",
    "createdAt": "2026-02-01T10:30:00"
  }
}

```

### **동작 방식**

- **방장만 업로드할 수 있습니다**
- 원본 이미지를 그대로 저장합니다 (AI 업스케일링 없음)
- 재촬영 시 빠른 피드백을 위해 이 API를 사용합니다
- 다시 촬영 시 새로운 `cutIndex`로 저장됩니다 (히스토리 유지)
- `cutIndex`는 1부터 시작하여 촬영할 때마다 1씩 증가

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

파일 형식이 올바르지 않을 때 (400)

```json
{
  "status": 400,
  "message": "허용되지 않는 파일 형식입니다.",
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

## **2. 중간 결과물 업로드 (화질 향상)**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/cuts/enhance` |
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
| image | MultipartFile | 필수 | 촬영 이미지 파일 (jpg, jpeg, png, webp) |

### **응답 예시**

```json
{
  "status": 201,
  "message": "화질 향상된 이미지가 업로드되었습니다.",
  "data": {
    "cutId": "550e8400-e29b-41d4-a716-446655440000",
    "cutIndex": 2,
    "imageUrl": "https://storage.googleapis.com/remeet-storage/cuts/550e8400-e29b-41d4-a716-446655440000.png",
    "createdAt": "2026-02-01T10:35:00"
  }
}

```

### **동작 방식**

- **방장만 업로드할 수 있습니다**
- Gemini AI를 통해 이미지 화질을 향상시킵니다
- 마음에 드는 사진을 선택했을 때 사용합니다
- 처리 시간이 걸리므로 WebSocket으로 진행 상태를 브로드캐스트합니다
- 다시 촬영 시 새로운 `cutIndex`로 저장됩니다 (히스토리 유지)

### **WebSocket 이벤트**

화질 향상 API 호출 시 다음 WebSocket 이벤트가 방의 모든 참가자에게 브로드캐스트됩니다:

#### **cut-processing** (처리 시작)

```json
{
  "status": "processing",
  "message": "이미지 화질 향상 중..."
}
```

#### **cut-enhanced** (처리 완료)

성공 시:
```json
{
  "status": "completed",
  "message": "이미지 화질 향상 완료",
  "cutId": "550e8400-e29b-41d4-a716-446655440000",
  "cutIndex": 2,
  "imageUrl": "https://storage.googleapis.com/remeet-storage/cuts/550e8400-e29b-41d4-a716-446655440000.png"
}
```

실패 시:
```json
{
  "status": "failed",
  "message": "이미지 화질 향상 실패"
}
```

### **예외 상황 예시**

(원본 업로드 API와 동일)

---

## **3. 중간 결과물 조회**

| 항목 | 값 |
| --- | --- |
| **Endpoint URI** | `/rooms/{roomCode}/cuts` |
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
  "message": "촬영 이미지를 조회했습니다.",
  "data": {
    "cutId": "550e8400-e29b-41d4-a716-446655440000",
    "cutIndex": 3,
    "imageUrl": "https://storage.googleapis.com/remeet-storage/cuts/550e8400-e29b-41d4-a716-446655440000.jpg",
    "createdAt": "2026-02-01T10:35:00"
  }
}

```

### **동작 방식**

- 가장 높은 `cutIndex`를 가진 이미지를 반환합니다
- 방장이 촬영 완료 후, 다른 참가자들이 이 API를 호출하여 결과를 확인합니다

### **예외 상황 예시**

촬영된 이미지가 없을 때 (404)

```json
{
  "status": 404,
  "message": "촬영된 이미지가 없습니다.",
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

## **플로우**

```
1. 방장이 촬영 버튼 클릭
   └─> POST /rooms/{roomCode}/cuts (원본 업로드 - 빠른 저장)

2. 서버가 응답 반환
   └─> 방장이 다른 참가자에게 이벤트 전파 (WebSocket)

3. 다른 참가자가 이미지 조회
   └─> GET /rooms/{roomCode}/cuts (중간 결과물 조회)

4. 다시찍기 시
   └─> POST /rooms/{roomCode}/cuts (새로운 cutIndex로 원본 저장)

5. 마음에 드는 사진 선택 후 화질 향상
   └─> POST /rooms/{roomCode}/cuts/enhance (AI 업스케일링)
   └─> WebSocket: cut-processing (처리 시작 알림)
   └─> WebSocket: cut-enhanced (처리 완료 알림)
```

---

## **권장 사용 패턴**

| 상황 | 사용 API |
| --- | --- |
| 재촬영 중 (빠른 피드백 필요) | `POST /cuts` (원본) |
| 최종 사진 선택 완료 | `POST /cuts/enhance` (화질 향상) |
| 다른 참가자가 결과 확인 | `GET /cuts` |

---
