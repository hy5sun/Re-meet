# 대기실 미디어 권한 처리

> 날짜: 2026-02-11
> 관련 파일:
> - `frontend/src/hooks/useMediaStream.ts`
> - `frontend/src/pages/prePhoto_1_SelectAIpartner.tsx`
> - `frontend/src/pages/prePhoto_2_WaitingRoom.tsx`
> - `frontend/src/stores/useWebRTCStore.ts`

---

## 1. 마이크 권한 거부 시 방 입장 실패

### 문제
브라우저에서 마이크 권한을 거부한 상태로 대기실에 입장하면 "방 입장에 실패했습니다" alert이 표시되고 입장이 불가능함.

### 원인
`useMediaStream.startStream()`이 `getUserMedia({ video: true, audio: true })` 호출 시 마이크 권한이 없으면 예외를 throw했고, 이 예외가 대기실 초기화 전체를 중단시킴.

### 시도한 방안
1. `startStream`이 예외 대신 `null`을 반환하도록 변경
2. 대기실에서 비디오+오디오 실패 시 비디오 전용으로 재시도하는 fallback 전략 적용

### 결과
마이크 권한 없이도 비디오 전용 스트림으로 방 입장 성공. 관련 로그:
```
[useMediaStream] 미디어 스트림 획득 실패: Permission denied
[WaitingRoom] 비디오+오디오 실패, 비디오만 재시도
```

### 수정 내용

**`useMediaStream.ts`** — 예외 대신 null 반환
```typescript
} catch (err) {
  const errorMessage = err instanceof Error ? err.message : "미디어 장치 접근 실패";
  console.warn("[useMediaStream] 미디어 스트림 획득 실패:", errorMessage);
  setError(errorMessage);
  setIsLoading(false);
  return null; // throw 대신 null 반환
}
```

**`prePhoto_2_WaitingRoom.tsx`** — fallback 전략
```typescript
let mediaStream = await startStream({ video: true, audio: true });
if (!mediaStream) {
  console.warn("[WaitingRoom] 비디오+오디오 실패, 비디오만 재시도");
  mediaStream = await startStream({ video: true, audio: false });
}
```

---

## 2. 마이크 권한 없을 때 "연결 중..." 오버레이가 사라지지 않음

### 문제
마이크 권한 거부 후 방 입장은 성공하지만, 영상 영역에 "연결 중..." 오버레이가 계속 표시됨.

### 원인
`participant.connected`는 `setParticipantStream()`이 호출될 때만 `true`로 설정됨. 스트림이 없으면 이 함수가 호출되지 않아 `connected`가 `false`로 유지되고, 오버레이가 사라지지 않음.

### 시도한 방안
스트림 없이 입장하는 경우에도 `connected: true`를 명시적으로 설정.

### 결과
스트림이 없어도 "연결 중..." 오버레이가 정상적으로 사라짐.

### 수정 내용

**`prePhoto_2_WaitingRoom.tsx`**
```typescript
if (mediaStream) {
  useWebRTCStore.getState().setMyStream(mediaStream);
} else {
  console.warn("[WaitingRoom] 미디어 스트림 없이 방 입장 진행");
  useRoomStore.getState().updateParticipant(user.id, { connected: true });
}
```

---

## 3. "방 입장에 실패했습니다" alert 중복 표시

### 문제
방 입장 실패 시 alert이 2번 연속으로 표시됨.

### 원인
`useWebRTCStore.joinRoom()` 내부 (line 557)에서 이미 alert을 띄우고 있는데, `prePhoto_2_WaitingRoom.tsx`의 `initialize()` catch 블록에서도 동일한 alert을 띄우고 있었음.

### 시도한 방안
대기실의 catch 블록에서 중복 alert 제거, `console.error`로 대체.

### 결과
alert이 1회만 표시됨.

### 수정 내용

**`prePhoto_2_WaitingRoom.tsx`**
```typescript
} catch (error) {
  if (cancelled) return;
  console.error("[WaitingRoom] initialize 에러:", error);
  // joinRoom 내부에서 이미 alert을 띄우므로 중복 alert 방지
}
```

---

## 4. 카메라 권한 없으면 대기실 입장 차단

### 문제
카메라 권한이 없는 상태에서도 대기실로 넘어갈 수 있었음. 카메라 영상은 필수이므로 입장 전에 차단해야 함.

### 원인
아바타 선택 페이지(`prePhoto_1_SelectAIpartner.tsx`)에서 카메라 권한을 사전 체크하지 않았음.

### 시도한 방안
"다음" 버튼 클릭 시 `getUserMedia({ video: true, audio: false })`로 카메라 권한을 사전 검증. 실패 시 alert 표시 후 진행 차단.

### 결과
카메라 권한이 없으면 alert("카메라 권한이 필요합니다...")이 표시되고 대기실로 이동하지 않음.

### 수정 내용

**`prePhoto_1_SelectAIpartner.tsx`** — handleNext 내 카메라 권한 체크
```typescript
try {
  const testStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  testStream.getTracks().forEach((t) => t.stop());
} catch {
  alert("카메라 권한이 필요합니다. 브라우저 설정에서 카메라 권한을 허용해주세요.");
  setIsCreating(false);
  return;
}
```

---

## 5. 대기실에서 마이크 권한 취소 시 영상이 까맣게 됨

### 문제
대기실에 입장한 후 브라우저 설정에서 마이크 권한을 취소하면 비디오 스트림까지 함께 죽어서 화면이 까맣게 변함.

### 원인
`getUserMedia({ video: true, audio: true })`로 생성한 `MediaStream`은 비디오/오디오 트랙을 모두 포함함. 브라우저에서 마이크 권한을 취소하면 오디오 트랙이 `ended` 상태가 되면서, 일부 브라우저에서는 동일 `MediaStream`에 속한 비디오 트랙까지 영향을 받아 영상이 중단됨.

### 시도한 방안
오디오 트랙의 `ended` 이벤트를 감지하여, 비디오 전용 스트림(`{ video: true, audio: false }`)을 새로 생성하고 `setMyStream`으로 교체.

### 결과
마이크 권한이 취소되어도 비디오 스트림이 자동 복구되어 영상이 정상 표시됨. 마이크 상태 UI도 `isAudioEnabled: false`로 업데이트됨.

### 수정 내용

**`prePhoto_2_WaitingRoom.tsx`** — 오디오 트랙 ended 리스너
```typescript
if (mediaStream) {
  useWebRTCStore.getState().setMyStream(mediaStream);

  // 오디오 트랙 ended 감지 → 비디오 전용 스트림으로 재생성
  mediaStream.getAudioTracks().forEach((track) => {
    track.addEventListener("ended", async () => {
      console.warn("[WaitingRoom] 오디오 트랙 ended, 비디오 전용 스트림 재생성");
      try {
        const videoOnlyStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        useWebRTCStore.getState().setMyStream(videoOnlyStream);
        useWebRTCStore.setState({ isAudioEnabled: false });
      } catch (err) {
        console.error("[WaitingRoom] 비디오 전용 스트림 재생성 실패:", err);
      }
    });
  });
}
```

---

## 정리: 미디어 권한 처리 흐름

```
[아바타 선택 페이지]
  └─ "다음" 클릭
      └─ 카메라 권한 체크 (getUserMedia video only)
          ├─ 실패 → alert("카메라 권한 필요") → 진행 차단
          └─ 성공 → testStream 해제 → 방 생성 → 대기실 이동

[대기실 초기화]
  └─ getUserMedia({ video: true, audio: true })
      ├─ 성공 → setMyStream + 오디오 트랙 ended 리스너 등록
      └─ 실패 → getUserMedia({ video: true, audio: false }) 재시도
              ├─ 성공 → setMyStream (마이크 없이 입장)
              └─ 실패 → connected: true 설정 (오버레이 방지)

[대기실 사용 중 마이크 권한 취소]
  └─ 오디오 트랙 ended 이벤트 발생
      └─ getUserMedia({ video: true, audio: false }) → 비디오 전용 스트림으로 교체
          └─ isAudioEnabled: false 설정
```
