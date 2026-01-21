# 📸 WebCut Project Documentation

## 1. 프로젝트 개요 (Project Overview)
**WebCut**은 오프라인 '인생네컷' 경험을 온라인으로 옮겨온 웹 서비스입니다.
단순한 화상 채팅을 넘어, **생성형 AI(Veo, Gemini)**가 만든 'AI 동반자'와 함께 사진을 찍거나, 친구들을 초대하여 실시간으로 프레임 사진을 촬영하고 꾸밀 수 있습니다.

* **핵심 가치:** 시공간의 제약 없는 추억 기록, AI 기술을 활용한 새로운 촬영 경험 제공
* **개발 목표:** 실시간성(Real-time) 보장, 대용량 트래픽 처리(Redis), 비동기 AI 프로세싱 구현

---

## 2. 기술 스택 (Tech Stack)

### Backend
* **Language:** Java 17+
* **Framework:** Spring Boot 3.x
* **Database:** * **MySQL 8.0:** 영구 데이터 저장 (회원, 아바타, 촬영 이력)
    * **Redis:** 실시간 세션 상태 관리, 초대 토큰, 인증 코드, 분산 락
* **ORM:** Spring Data JPA, QueryDSL
* **Security:** Spring Security, JWT (Access/Refresh Token)
* **Real-time:**
    * **WebSocket (STOMP):** 게임 로직, 카운트다운, 상태 동기화 (Signaling & Control)
    * **WebRTC:** 실시간 화상/음성 스트리밍 (P2P Mesh Network)
* **AI Integration:**
    * Google Gemini API (이미지 검증, 프롬프트 생성)
    * Google Veo API (영상 생성 - 비동기 처리)
* **Infra:** AWS S3 (이미지/영상 스토리지)

---

## 3. 담당자별 역할 (R&R)

| 담당자 | 역할 | 핵심 기능 및 구현 상세 |
| :--- | :--- | :--- |
| **순우 (Member A)** | 인증/회원, 결과물 | - JWT/Spring Security 인증 아키텍처 설계<br>- 이메일 인증 (SMTP)<br>- S3 파일 업로드/다운로드 및 Presigned URL<br>- 이미지 후처리 및 저장 |
| **효선 (Member B)** | **AI 아바타, 세션 관리** | - **AI 동반자 생성 프로세스 (비동기 처리, Polling/SSE)**<br>- **친구 초대 시스템 (링크 생성/검증)**<br>- 촬영 대기실 입장 및 세션 생명주기 관리<br>- 랜덤 포즈 기반 AI 영상 생성 로직 |
| **주석 (Member C)** | 실시간 로직, WebRTC | - WebRTC 시그널링 서버 구현<br>- WebSocket을 통한 대기실/촬영 상태 동기화 (Ready, Timer)<br>- Redis 활용한 동시성 제어 (Redisson)<br>- 촬영 타이밍 제어 및 합성 프리뷰 |

---

## 4. 핵심 비즈니스 로직 & 아키텍처

### 4.1. Real-time Architecture (Two-Track Strategy)
* **Video/Audio:** **WebRTC**를 사용하여 P2P로 데이터를 전송합니다. 서버 부하를 줄이고 레이턴시를 최소화합니다.
* **Game Logic:** **WebSocket(STOMP)**을 사용합니다. 모든 상태(Ready 여부, 카운트다운, 필터 변경 등)는 서버(Redis)가 'Single Source of Truth'로 관리하며 클라이언트에게 브로드캐스팅합니다.
    * *이유:* P2P로 로직을 처리하면 네트워크 지연에 따라 사용자 간 타이밍 불일치(Sync issue)가 발생하기 때문입니다.

### 4.2. AI Avatar Generation (Async Processing)
1.  사용자가 사진 업로드 → S3 저장.
2.  서버가 `poses` 테이블에서 랜덤 포즈 추출 + 사용자 페르소나 조합 → 프롬프트 생성.
3.  AI 모델(Veo)에 영상 생성 요청 후 `202 Accepted` 반환 (상태: `PENDING`).
4.  백그라운드에서 생성이 완료되면 상태를 `COMPLETED`로 변경 및 S3 URL 저장.
5.  클라이언트는 Polling 또는 SSE를 통해 완료 알림 수신.

### 4.3. Session & Invitation
* 방 생성 시 MySQL에 `shooting_sessions` 기록.
* 초대 링크 생성 시 난수 코드를 발급하고 **Redis/MySQL**에 저장 (유효기간 설정).
* 대기실 입장 시 DB 정보를 **Redis 캐시**(`room:{id}`)로 로딩하여 이후 로직은 Redis에서만 처리 (속도 향상).
* 촬영 종료 시 Redis의 참여자 목록을 MySQL `shooting_session_participants`로 일괄 저장 (Write-back).

---

## 5. 데이터베이스 설계 (ERD)

### 5.1. 회원 및 인증 (Member Domain)
* **members:** 회원 기본 정보 (email, nickname, password 등).
* **email_verifications:** 회원가입용 이메일 인증 코드 (TTL 적용).
* **refresh_tokens:** JWT 재발급용 토큰 저장소.
* **terms / member_terms:** 약관 및 동의 내역.

### 5.2. AI 아바타 (Avatar Domain)
* **avatars:** 아바타 기본 정보 (이름, 원본 사진 URL).
* **avatar_persona_profile:** 아바타의 성격, 말투, 특징 상세 데이터.
* **poses:** AI 영상 생성에 사용할 사전에 정의된 포즈 및 프롬프트.
* **avatar_videos:** 실제 생성된 아바타 영상 파일 목록 (1 아바타 N 영상, 상태값 포함).

### 5.3. 세션 및 초대 (Session Domain)
* **shooting_sessions:** 방 정보 (방장 ID, 상태, 컷 수 등).
* **shooting_session_participants:** 해당 방에 참여한 회원 목록 (촬영 종료 후 저장).
* **session_invitations:** 친구 초대용 링크 코드 및 만료 시간.

### 5.4. 결과물 (Photo Domain)
* **photos:** 촬영된 최종 결과물 이미지 및 타임랩스 영상 URL (세션 ID에 종속).

---

## 6. DB Schema (Mermaid)

``` mermaid
erDiagram
    %% 회원 및 인증
    MEMBERS ||--o{ REFRESH_TOKENS : has
    MEMBERS ||--o{ EMAIL_VERIFICATIONS : requests
    MEMBERS ||--o{ MEMBER_TERMS : agrees
    TERMS ||--o{ MEMBER_TERMS : defines

    %% AI 아바타
    MEMBERS ||--o{ AVATARS : owns
    AVATARS ||--|| AVATAR_PERSONA_PROFILE : has_details
    AVATARS ||--o{ AVATAR_VIDEOS : includes
    POSES ||--o{ AVATAR_VIDEOS : used_in

    %% 세션 및 초대
    MEMBERS ||--o{ SHOOTING_SESSIONS : hosts
    SHOOTING_SESSIONS ||--o{ SHOOTING_SESSION_PARTICIPANTS : contains
    MEMBERS ||--o{ SHOOTING_SESSION_PARTICIPANTS : participates
    SHOOTING_SESSIONS ||--o{ SESSION_INVITATIONS : generates

    %% 사진
    SHOOTING_SESSIONS ||--o{ PHOTOS : produces

    MEMBERS {
        binary16 id PK
        varchar email UK
        varchar nickname
        varchar password
    }

    AVATAR_VIDEOS {
        binary16 id PK
        varchar status "PENDING, COMPLETED"
        varchar video_url
    }

    SHOOTING_SESSIONS {
        binary16 id PK
        varchar status "ONGOING, FINISHED"
        int cut_count
    }
```

## 7. API Convention & Response Structure

### 7.1. Common Response Wrapper
모든 API 응답은 `ApiResponse<T>` 형태의 통일된 JSON 구조를 따릅니다. 이를 통해 프론트엔드에서 성공/실패 여부를 일관성 있게 처리할 수 있습니다.

**기본 구조 (JSON)**
``` json
{
  "success": true,          // 요청 성공 여부 (true/false)
  "data": { ... },          // 성공 시 반환되는 실제 데이터 (Generic)
  "error": null             // 실패 시 반환되는 에러 객체 (성공 시 null)
}
```

### 7.2. Success Response Strategy
API 호출 성공 시, HTTP Status Code와 함께 일관된 데이터 구조를 반환합니다.

* **동기 처리 (Synchronous)**
    * **HTTP 200 OK:** 일반적인 조회, 수정, 삭제 성공.
    * **HTTP 201 Created:** 리소스 생성 성공 (회원가입, 방 생성, 초대 링크 생성 등).
    * **Response Example:**
        ``` json
        {
          "success": true,
          "data": {
            "id": "uuid-1234-5678",
            "name": "효선",
            "createdAt": "2026-01-21T10:00:00"
          },
          "error": null
        }
        ```

* **비동기 처리 (Asynchronous) - AI 영상 생성**
    * **HTTP 202 Accepted:** AI 영상 생성과 같이 처리 시간이 긴 작업(Long-polling/SSE 필요)의 경우, 요청 접수 상태만 반환합니다.
    * **Response Example:**
        ```json
        {
          "success": true,
          "data": {
            "jobId": "job-abc-123",
            "status": "PENDING",
            "message": "영상 생성 요청이 접수되었습니다. 완료까지 약 1분이 소요됩니다."
          },
          "error": null
        }
        ```

### 7.3. Error Handling Strategy (`GlobalExceptionHandler`)
Spring의 `@RestControllerAdvice`를 사용하여 모든 예외를 전역적으로 처리합니다. 클라이언트는 항상 동일한 에러 포맷을 수신합니다.

* **Error Response Structure:**
    ```json
    {
      "success": false,
      "data": null,
      "error": {
        "code": "INVITATION_EXPIRED",      // 프론트엔드 분기 처리용 코드
        "message": "초대 링크 유효기간이 만료되었습니다." // 사용자 노출용 메시지
      }
    }
    ```

* **Key Error Codes (Domain Specific):**

| Domain | HTTP Status | Error Code | Description |
| :--- | :--- | :--- | :--- |
| **Common** | 400 | `INVALID_INPUT_VALUE` | Request Body 유효성 검사(@Valid) 실패 |
| **Auth** | 401 | `UNAUTHORIZED` | 인증 토큰이 없거나 만료됨 |
| **Auth** | 403 | `ACCESS_DENIED` | 리소스 접근 권한 부족 (방장 권한 등) |
| **Member** | 409 | `EMAIL_DUPLICATION` | 이미 가입된 이메일 |
| **Session** | 404 | `SESSION_NOT_FOUND` | 존재하지 않거나 종료된 방 |
| **Session** | 400 | `SESSION_FULL` | 방 인원 초과 |
| **Invite** | 404 | `INVITATION_NOT_FOUND` | 존재하지 않는 초대 코드 |
| **Invite** | 400 | `INVITATION_EXPIRED` | 만료된 초대 코드 |
| **Avatar** | 400 | `AI_GENERATION_FAILED` | 외부 AI API 호출 실패 또는 쿼터 초과 |
| **Avatar** | 404 | `VIDEO_NOT_FOUND` | 생성된 영상을 찾을 수 없음 |

### 7.4. Implementation Guidelines (For AI Assistant)
AI가 코드를 작성할 때 다음 규칙을 준수해야 합니다.

1.  **Controller:**
    * 반환 타입은 반드시 `ResponseEntity<ApiResponse<T>>` 형식을 사용한다.
    * 성공 응답 시 `ApiResponse.success(data)` 정적 팩토리 메서드를 사용한다.
    * 생성 성공 시 `ResponseEntity.status(HttpStatus.CREATED).body(...)`를 사용한다.

2.  **Service & Exception:**
    * `Optional`을 반환하는 대신, 데이터가 없으면 즉시 예외를 던진다.
    * 예: `memberRepository.findById(id).orElseThrow(() -> new CustomException(ErrorCode.MEMBER_NOT_FOUND));`

3.  **DTO:**
    * Entity를 직접 반환하지 않고, 반드시 `ResponseDto`로 변환하여 반환한다.
    * Request DTO에는 Java Bean Validation (`@NotNull`, `@Email` 등)을 적용한다.