## API 명세

주의: 모든 api는 api/v1/ 아래에 구현됩니다.

| API 설명 | Endpoint URI | Method | 날짜 | 도메인 | 사용자 |
|---|---|---|---|---|---|
| 로그아웃 | /auth/logout | POST | 2026-01-06 | auth | user |
| 회원가입 | /auth/join | POST | 2026-01-06 | auth | anonymous |
| 회원 탈퇴 (soft delete) | /auth/withdraw | DELETE | 2026-01-06 | auth | user |
| 로그인 (액세스/리프레시 토큰 발급) | /auth/login | POST | 2026-01-06 | auth | anonymous |
| 토큰 재발급 | /auth/token/refresh | POST | 2026-01-06 | auth | anonymous |
| 이메일 인증코드 발송 | /auth/email/send | POST | 2026-01-21 | auth | anonymous |
| 이메일 인증코드 검증 | /auth/email/verify | POST | 2026-01-21 | auth | anonymous |
| 촬영 방 생성 및 호스트 입장 | /rooms | POST | 2026-01-21 | room |  |
| 배경 설정 및 합성 프리뷰 생성 | /rooms/{roomCode}/background | POST | 2026-01-21 | room |  |
| 방 정보 및 참가자 상태 조회 | /rooms/{roomCode} | GET | 2026-01-21 | room | anonymous |
| 준비 상태 변경 (Ready Sync) | /rooms/{roomCode}/ready | PATCH | 2026-01-21 | room | anonymous |
| 촬영 방 생성 및 호스트 입장 | /rooms | POST | 2026-01-21 | room | user |
| 방 정보 및 참가자 상태 조회 | /rooms/{roomCode} | GET | 2026-01-21 | room | user |
| 준비 상태 변경 (Ready Sync) | /rooms/{roomCode}/ready | POST | 2026-01-21 | room | user |
| 배경 설정 | /rooms/{roomCode}/background | POST | 2026-01-21 | room | user |
| 촬영 컷별 최종 좌표 스냅샷 저장 | /rooms/{roomCode}/capture | POST | 2026-01-21 | room | user |
| 최종 결과물 업로드 및 세션 종료 | /rooms/{roomCode}/complete | POST | 2026-01-21 | room | user |
| websocket |  |  |  | room | user |
| 촬영 방 입장 | /rooms/{roomCode}/join | POST | 2026-01-21 | room | user |
| 촬영 방 나가기 | /rooms/{roomCode}/leave | DELETE | 2026-01-21 | room | user |
| 촬영시작 | /rooms/{roomCode}/start | POST | 2026-01-21 | room |  |
| 중간결과물 업로드 | /rooms/{roomCode}/cuts | POST | 2026-01-21 | room |  |
| 중간결과물 조회 | /rooms/{roomCode}/cuts | GET | 2026-01-21 | room |  |
| 초대 요청 및 알림 전송 | /rooms/{roomCode}/invites | POST | 2026-01-24 | room | user |
| 알림 구독 (SSE) | /notifications/subscribe | GET | 2026-01-24 | room | user |
| 아바타 생성 | members/{memberId}/avatars | POST | 2026-01-21 | avatars | user |
| 내 아바타 목록 조회 | members/{memberId}/avatars | GET | 2026-01-21 | avatars | user |
| 아바타 삭제 | members/{memberId}/avatars/{avatarId} | DELETE | 2026-01-21 | avatars | user |
| 영상 생성 | /members/{memberId}/avatars/{avatarId}/videos | POST | 2026-01-25 | avatars | user |
| 아바타 영상 목록 조회 | members/{memberId}/avatars/{avatarId}/videos | GET | 2026-01-21 | videos | user |
| 영상 생성 상태 조회 | members/{memberId}/avatars/{avatarId}/videos/status | GET | 2026-01-21 | videos | user |
| 아바타 영상 선택 (단일 조회) | /members/{memberId}/avatars/{avatarId}/video/{videoId} | GET | 2026-01-21 | videos | user |
| 내 정보 조회(마이페이지) | /members/{memberId} | GET | 2026-01-21 | members | user |
| 내 정보 수정 | /members/{memberId} | PATCH | 2026-01-21 | members | user |
| 비밀번호 확인(수정/탈퇴 전) | /members/password/check | POST | 2026-01-21 | members | user |
| 이메일 중복 체크 | /members/email-check?email={email} | GET | 2026-01-21 | members | anonymous |
| 닉네임 중복 체크 | /members/nickname-check?nickname={nickname} | GET | 2026-01-21 | members | anonymous |
| 사용자 검색 | /members/search?nickname={nickname} | GET | 2026-01-24 | members | user |
| 사진 AI 프롬프트 전달 (프엔 호출 X) | /photos/enhance | POST | 2026-01-21 | Photos | user |
