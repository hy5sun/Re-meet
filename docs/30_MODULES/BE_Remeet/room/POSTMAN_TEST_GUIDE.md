# WebSocket Join/Disconnect 포스트맨 테스트 가이드

---

## 사전 준비

1. Postman 최신 버전 설치 (Socket.IO 지원 필요)
2. 백엔드 서버 실행 (Spring Boot + Socket.IO)
   - REST API: `http://localhost:8080`
   - Socket.IO: `http://localhost:8092`

---

## 테스트 순서

```
[1] 방 생성 (REST API, JWT 인증 필요)
     ↓ roomCode + hostId 획득
[2] Socket.IO 연결
     ↓
[3] join 테스트 (정상 / 실패 케이스)
     ↓
[4] user-joined 수신 확인
     ↓
[5] disconnect → user-disconnected 확인
     ↓
[6] 재연결 → user-reconnected 확인
     ↓
[7] 강퇴 → user-kicked 확인
```

---

## 1단계: 방 생성 (REST API)

> **인증 필요**: 방 생성은 JWT 토큰이 필요합니다. 로그인 후 쿠키의 access_token을 사용하세요.

### 요청

```
POST http://localhost:8080/api/v1/rooms
Content-Type: application/json
Cookie: access_token=<JWT 토큰>
```

```json
{
  "totalCuts": 4
}
```

> `avatarVideoId`, `backgroundPreviewId`는 선택사항이라 안 넣어도 됨

### 응답 예시

```json
{
  "success": true,
  "message": "방이 생성되었습니다.",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "roomCode": "615308",
    "hostId": "a1b2c3d4-...",
    "status": "WAITING",
    "totalCuts": 4,
    "participants": []
  }
}
```

> **`roomCode`를 복사해두세요** — 이후 모든 테스트에 사용됩니다.

---

## 2단계: Socket.IO 연결

Postman에서 **New → Socket.IO** 선택

| 항목 | 값 |
|------|-----|
| URL | `http://localhost:8092` |
| Path | `/socket.io` (기본값) |
| Namespace | `/ws-signaling` |
| Transport | WebSocket |

### 연결 설정

1. Postman 상단 `+` → `Socket.IO` 선택
2. URL에 `http://localhost:8092` 입력
3. Namespace에 `/ws-signaling` 입력
4. **Connect** 클릭
5. 하단에 `Connected` 메시지 확인

---

## 3단계: join 테스트

### 테스트 3-1: 정상 입장

**이벤트명**: `join`

```json
{
  "roomCode": "615308",
  "userId": "11111111-1111-1111-1111-111111111111",
  "nickname": "유저A"
}
```

**ACK 확인** (Postman 하단 응답):

```json
{
  "success": true,
  "message": "입장 성공",
  "participants": [
    {
      "userId": "11111111-1111-1111-1111-111111111111",
      "nickname": "유저A",
      "isHost": false,
      "ready": false,
      "connected": true
    }
  ]
}
```

> Postman에서 ACK를 보려면 emit 시 `Ack` 체크박스를 켜야 합니다.

---

### 테스트 3-2: 두 번째 유저 입장 (탭 2개 사용)

**새 Socket.IO 탭**을 열고 같은 방법으로 연결한 뒤:

```json
{
  "roomCode": "615308",
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B"
}
```

**확인할 것**:
- **유저B의 ACK**: `success: true`, `participants` 배열에 유저A, 유저B 모두 포함
- **유저A의 탭**: `user-joined` 이벤트 수신됨 (자동으로 하단 로그에 표시)

```json
// 유저A가 수신하는 user-joined 이벤트
{
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B"
}
```

---

### 테스트 3-3: 존재하지 않는 방

```json
{
  "roomCode": "999999",
  "userId": "11111111-1111-1111-1111-111111111111",
  "nickname": "유저A"
}
```

**ACK 확인**:

```json
{
  "success": false,
  "reason": "ROOM_NOT_FOUND",
  "message": "존재하지 않는 방입니다."
}
```

---

### 테스트 3-4: 인원 초과 (4번째 유저)

유저A, B, C가 이미 입장한 상태에서 4번째 탭으로:

```json
{
  "roomCode": "615308",
  "userId": "44444444-4444-4444-4444-444444444444",
  "nickname": "유저D"
}
```

**ACK 확인**:

```json
{
  "success": false,
  "reason": "ROOM_FULL",
  "message": "방 인원이 가득 찼습니다."
}
```

---

## 4단계: disconnect → user-disconnected 테스트

### 절차

1. 유저A, 유저B 둘 다 접속된 상태
2. **유저B의 탭에서 Disconnect 클릭**
3. **유저A의 탭 확인** → `user-disconnected` 이벤트 수신

**유저A가 수신하는 이벤트**:

```json
// 이벤트명: user-disconnected
{
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B",
  "reason": "CONNECTION_LOST"
}
```

---

## 5단계: 재연결 → user-reconnected 테스트

### 절차

1. 유저A, 유저B 둘 다 접속된 상태
2. **유저B의 탭에서 Disconnect** (또는 네트워크 끊김 시뮬레이션)
3. 유저A에서 `user-disconnected` 수신 확인
4. **새 Socket.IO 탭**을 열고 연결
5. **같은 userId**로 join:

```json
{
  "roomCode": "615308",
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B"
}
```

**확인할 것**:
- **유저B(새 탭)의 ACK**: `success: true`, `message: "재연결 성공"`
- **유저A의 탭**: `user-reconnected` 이벤트 수신

```json
// 이벤트명: user-reconnected
{
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B"
}
```

---

## 6단계: 재입장 (끊지 않고 같은 userId로 join)

기존 소켓이 연결된 상태에서 **새 탭**으로 같은 userId join을 보내면:

1. 기존 소켓이 **서버에 의해 강제 종료**됨
2. 새 탭에서 ACK 수신: `"재연결 성공"`
3. 다른 참가자에게 `user-reconnected` broadcast

> 이 경우 `user-disconnected`는 broadcast되지 않습니다 (재연결로 판단되어 건너뜀)

---

## 7단계: 강퇴(kick) 테스트

### 절차

1. 유저A(방장), 유저B, 유저C 3명 접속 상태
2. **유저A(방장)의 탭에서** `kick` 이벤트 emit:

```json
{
  "roomCode": "615308",
  "requesterId": "a1b2c3d4-...",
  "targetUserId": "22222222-2222-2222-2222-222222222222"
}
```

> `requesterId`에는 방 생성 시 응답의 `hostId` 값을 넣어야 합니다.

**확인할 것**:
- **유저A(방장)의 ACK**: `true`
- **유저B의 탭**: `user-kicked` 이벤트 수신 후 소켓 자동 종료
- **유저C의 탭**: `user-kicked` 이벤트 수신

```json
// 이벤트명: user-kicked
{
  "userId": "22222222-2222-2222-2222-222222222222",
  "nickname": "유저B"
}
```

### 테스트 7-1: 방장이 아닌 유저가 강퇴 시도

```json
{
  "roomCode": "615308",
  "requesterId": "22222222-2222-2222-2222-222222222222",
  "targetUserId": "33333333-3333-3333-3333-333333333333"
}
```

**ACK 확인**: `false` (방장만 강퇴 가능)

### 테스트 7-2: 강퇴 후 새 유저 입장

유저B가 강퇴된 후, **새 유저D**가 join하면 정상 입장 가능 (빈 자리 생김):

```json
{
  "roomCode": "615308",
  "userId": "44444444-4444-4444-4444-444444444444",
  "nickname": "유저D"
}
```

**ACK 확인**: `success: true`

---

## 테스트 체크리스트

| # | 테스트 | 확인 항목 | 결과 |
|---|--------|----------|------|
| 1 | 방 생성 (인증) | JWT 토큰으로 요청 시 roomCode + hostId 반환됨 | ☐ |
| 2 | 정상 join | ACK에 `success: true` + `participants` 배열 | ☐ |
| 3 | 2번째 유저 join | 1번째 유저에게 `user-joined` 수신됨 | ☐ |
| 4 | 3번째 유저 join | ACK에 participants 3명 포함 | ☐ |
| 5 | 4번째 유저 join | ACK에 `reason: "ROOM_FULL"` | ☐ |
| 6 | 없는 방 join | ACK에 `reason: "ROOM_NOT_FOUND"` | ☐ |
| 7 | disconnect | 다른 유저에게 `user-disconnected` 수신됨 | ☐ |
| 8 | 재연결 (끊고 재join) | ACK `"재연결 성공"` + `user-reconnected` 수신됨 | ☐ |
| 9 | 재입장 (안 끊고 재join) | 기존 소켓 강제 종료 + `user-reconnected` | ☐ |
| 10 | 방장 강퇴 | ACK `true` + `user-kicked` broadcast + 대상 소켓 종료 | ☐ |
| 11 | 비방장 강퇴 시도 | ACK `false` | ☐ |
| 12 | 강퇴 후 새 유저 입장 | 빈 자리에 정상 입장 가능 | ☐ |

---

## 포스트맨 Socket.IO 팁

- **이벤트 리스닝**: 연결 후 좌측 `Events` 탭에서 `user-joined`, `user-disconnected`, `user-reconnected`, `user-kicked`를 추가해야 수신 이벤트가 보임
- **ACK 확인**: emit 영역에서 `Ack` 토글을 켜야 서버 응답을 볼 수 있음
- **여러 탭**: 유저별로 탭을 분리하면 각각의 수신 이벤트를 확인하기 편함
- **UUID**: 하이픈 포함 표준 형식 사용 (`11111111-1111-1111-1111-111111111111`)
