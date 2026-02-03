# 프론트엔드 로컬 개발 환경 버그 수정 기록

> 날짜: 2026-02-02
> 증상: 로그인 후 동반자 선택 → 다음으로 넘어가기 시 "방 생성에 실패했습니다" 발생, 쿠키 전부 삭제됨

---

## 1. API 요청이 Vite 프록시를 우회하는 문제 (쿠키 소실)

### 파일
- `frontend/.env`
- `frontend/src/api/instance.ts`

### 증상
- `/api/v1/rooms` POST 요청에서 401 인증 실패
- 서버 로그: "필수 쿠키가 누락되었습니다"
- alert 확인 후 쿠키 전부 삭제됨

### 원인
`.env`에 `VITE_API_BASE_URL=https://i14a706.p.ssafy.io`가 설정되어 있어 axios 요청이 원격 서버로 **직접 cross-origin** 요청을 보냄. Vite에 프록시 설정(`/api` → remote)이 있었지만 baseURL이 전체 URL이라 프록시를 완전히 우회함.

cross-origin 상태에서 `localhost`에 저장된 쿠키가 `i14a706.p.ssafy.io` 도메인으로 전달되지 않아 서버 인증 실패. 401 인터셉터가 토큰 리프레시 시도 → 실패 → `logout()` 호출 → `Cookies.remove()` → 쿠키 전부 삭제.

### 수정

**`.env`**
```diff
- VITE_API_BASE_URL=https://i14a706.p.ssafy.io
+ VITE_API_BASE_URL=
```

**`src/api/instance.ts`**
```diff
- const API_BASE_URL =
-   import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
+ const API_BASE_URL =
+   import.meta.env.VITE_API_BASE_URL ?? "";
```

`||`는 빈 문자열을 falsy로 취급하여 fallback이 사용되므로, `??` (nullish coalescing)로 변경하여 빈 문자열을 유효한 값으로 인식하게 함. 결과적으로 `baseURL`이 `/api/v1` (상대 경로)이 되어 Vite 프록시를 통해 요청이 전달됨.

---

## 2. Socket.IO 시그널링 서버 SSL 프로토콜 에러

### 파일
- `frontend/.env`
- `frontend/vite.config.ts`
- `frontend/src/services/signaling/WebSocketSignalingService.ts`

### 증상
- 대기실 진입 시 "방 입장에 실패했습니다" 에러
- 콘솔: `net::ERR_SSL_PROTOCOL_ERROR`

### 원인 1: 하드코딩된 시그널링 URL
`WebSocketSignalingService.ts`에서 환경변수 대신 `"/ws-signaling"`이 하드코딩되어 있었음. `io("/ws-signaling")`은 Socket.IO가 `localhost:5173`에 네임스페이스 `/ws-signaling`으로 접속을 시도하며, HTTP 경로는 기본값 `/socket.io/`를 사용함. Vite 프록시는 `/ws-signaling` 경로만 프록시하므로 `/socket.io/` 요청은 매칭되지 않음.

### 원인 2: HTTPS 프로토콜
포트 8092의 netty-socketio 서버가 평문 HTTP로 동작하는데 `https://`로 접속 시도 → TLS 핸드셰이크 실패.

### 수정

**`WebSocketSignalingService.ts`** — 환경변수 사용 복원
```diff
- const signalingUrl = "/ws-signaling"; // 직접 지정
+ const signalingUrl =
+   import.meta.env.VITE_SIGNALING_URL ||
+   `${window.location.origin}/ws-signaling`;
```

**`.env`** — HTTP로 변경
```diff
- VITE_SIGNALING_URL=https://i14a706.p.ssafy.io:8092/ws-signaling
+ VITE_SIGNALING_URL=http://i14a706.p.ssafy.io:8092/ws-signaling
```

**`vite.config.ts`** — 프록시 타겟도 HTTP로 변경
```diff
- target: "https://i14a706.p.ssafy.io:8092",
+ target: "http://i14a706.p.ssafy.io:8092",
```

---

## 3. 대기실 useEffect에서 Socket 즉시 연결 해제

### 파일
- `frontend/src/pages/prePhoto_2_WaitingRoom.tsx`

### 증상
- Socket.IO 연결 성공 후 36ms 만에 연결 해제
- 서버 로그에 `Session added` 직후 `Client disconnected` 기록
- UI에 "방 정보를 불러오는 중..." 표시 후 멈춤

### 원인
`useEffect`의 dependency array에 `handled` state가 포함되어 있었음:

```typescript
useEffect(() => {
  if (handled || hasJoined) return;
  // ... initialize() → setHandled(true)
  return () => { leaveRoom(); resetHasJoined(); };
}, [isAuthenticated, user, roomCode, handled]); // ← handled이 문제
```

1. 이펙트 실행 → `initialize()` → Socket 연결 성공 → `setHandled(true)`
2. `handled` 변경으로 이펙트 재실행 트리거
3. **재실행 전 cleanup 함수 실행** → `leaveRoom()` → Socket 연결 해제
4. 새 이펙트에서 `handled=true`이므로 가드에서 리턴 → 재연결 불가

### 수정

`handled` state 제거, `cancelled` 패턴 도입:

```typescript
useEffect(() => {
  if (hasJoined) return;
  // ... validation ...

  let cancelled = false;

  const initialize = async () => {
    try {
      const mediaStream = await startStream();
      if (cancelled) return;
      // ...
      await joinRoom(roomCode, user.id, user.nickname);
      if (cancelled) return;
      setHasJoined(true);
    } catch (error) {
      if (cancelled) return;
      alert("방 입장에 실패했습니다.");
    }
  };

  initialize();

  return () => {
    cancelled = true;
    stopStream();
    leaveRoom();
    resetHasJoined();
  };
}, [isAuthenticated, user, roomCode]); // handled 제거
```

- `hasJoined` (zustand store)만을 가드로 사용 — cleanup에서 `resetHasJoined()`로 리셋되므로 React StrictMode 더블 마운트에서도 안전
- `cancelled` 플래그로 cleanup 이후 진행 중이던 비동기 작업 중단
- dependency array에서 `handled` 제거하여 불필요한 이펙트 재실행 방지
