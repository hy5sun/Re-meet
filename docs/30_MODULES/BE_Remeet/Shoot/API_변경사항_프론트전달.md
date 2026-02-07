# API 변경사항 (최종 결과물 - 참가자별 업로드)

## 변경 배경

기존에는 방장만 최종 이미지를 업로드할 수 있었으나, 이제 **모든 참가자가 각자 꾸미고 업로드**할 수 있도록 변경되었습니다.

---

## 변경 요약

| 항목 | 기존 | 변경 후 |
| --- | --- | --- |
| 최종 이미지 업로드 | 방장만 가능 | **모든 참가자** 가능 |
| 타임랩스 업로드 | 방장만 가능 | 방장만 가능 (변경 없음) |
| 결과물 저장 단위 | 방 1개당 1개 | **방 + 참가자** 단위 (1인 1개) |
| 결과 조회 | 단일 객체 반환 | **전체 참가자 목록** 반환 |
| 내 결과 조회 | 없음 | **신규 추가** |
| 앨범 조회 | 변경 없음 | 응답에 `memberId` 추가 |

---

## 1. `POST /rooms/{roomCode}/complete/image` - 최종 이미지 업로드

### 변경 내용
- 방장뿐 아니라 **모든 참가자가 호출 가능**
- 각 참가자의 토큰으로 요청하면 본인의 결과물이 생성/갱신됨

### 응답 변경
- **`memberId` 필드 추가**

```json
{
  "status": 201,
  "message": "최종 이미지가 업로드되었습니다.",
  "data": {
    "resultId": "...",
    "roomId": "...",
    "memberId": "...",       // 추가됨
    "finalImageUrl": "...",
    "timelapseUrl": null,
    "createdAt": "..."
  }
}
```

### 프론트 작업 필요
- 꾸미기 완료 후 **각 참가자가 개별적으로** 이 API를 호출하도록 변경
- 기존에 방장만 호출하던 로직 제거

---

## 2. `POST /rooms/{roomCode}/complete/timelapse` - 타임랩스 업로드

### 변경 없음 (방장 전용 유지)

### 응답 변경
- **`memberId` 필드 추가** (방장의 memberId가 들어감)

---

## 3. `GET /rooms/{roomCode}/result` - 결과물 조회 (Breaking Change)

### 응답 구조 변경

**기존** (단일 객체):
```json
{
  "status": 200,
  "message": "최종 결과물을 조회했습니다.",
  "data": {
    "resultId": "...",
    "roomId": "...",
    "finalImageUrl": "...",
    "timelapseUrl": "...",
    "createdAt": "..."
  }
}
```

**변경 후** (방 전체 결과):
```json
{
  "status": 200,
  "message": "최종 결과물을 조회했습니다.",
  "data": {
    "roomId": "...",
    "timelapseUrl": "...",
    "participants": [
      {
        "resultId": "...",
        "roomId": "...",
        "memberId": "...",
        "finalImageUrl": "...",
        "timelapseUrl": "...",
        "createdAt": "..."
      },
      {
        "resultId": "...",
        "roomId": "...",
        "memberId": "...",
        "finalImageUrl": "...",
        "timelapseUrl": null,
        "createdAt": "..."
      }
    ]
  }
}
```

### 프론트 작업 필요
- `data.finalImageUrl` → `data.participants[].finalImageUrl`로 접근 방식 변경
- `data.timelapseUrl` → 최상위 `data.timelapseUrl` 사용 (방장 레코드에서 추출됨)
- 참가자별 결과물을 리스트로 렌더링

---

## 4. `GET /rooms/{roomCode}/result/me` - 내 결과물 조회 (신규)

### 신규 API
- 인증 필수 (Authorization 헤더)
- 본인이 업로드한 결과물만 반환

```json
{
  "status": 200,
  "message": "내 결과물을 조회했습니다.",
  "data": {
    "resultId": "...",
    "roomId": "...",
    "memberId": "...",
    "finalImageUrl": "...",
    "timelapseUrl": null,
    "createdAt": "..."
  }
}
```

업로드 안 했으면 `data: null`

### 프론트 용도
- 다운로드, 공유 등에서 본인 결과물만 필요할 때 사용

---

## 5. `GET /me/album` - 앨범 조회

### 응답 변경
- 각 항목에 **`memberId` 필드 추가**
- 본인이 직접 업로드한 결과물만 반환됨 (기존과 동일한 의미)

```json
{
  "data": [
    {
      "resultId": "...",
      "roomId": "...",
      "memberId": "...",     // 추가됨
      "finalImageUrl": "...",
      "timelapseUrl": "...",
      "createdAt": "..."
    }
  ]
}
```

### 프론트 작업 필요
- `AlbumItem` 타입에 `memberId: string` 추가

---

## 프론트 타입 변경 요약

```typescript
// 기존
type AlbumItem = {
  resultId: string;
  roomId: string;
  finalImageUrl: string | null;
  timelapseUrl: string | null;
  createdAt: string;
};

// 변경 후
type ShootResultItem = {
  resultId: string;
  roomId: string;
  memberId: string;          // 추가
  finalImageUrl: string | null;
  timelapseUrl: string | null;
  createdAt: string;
};

// 신규 - 방 전체 결과
type RoomShootResult = {
  roomId: string;
  timelapseUrl: string | null;
  participants: ShootResultItem[];
};
```
