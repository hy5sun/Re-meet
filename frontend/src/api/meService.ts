/**
 * [FIX] 내 정보 조회 API 수정
 *
 * 변경 전 문제:
 * 1. 엔드포인트가 "/auth/me"였으나 백엔드에 해당 엔드포인트 없음 → 404
 * 2. response.data로 파싱했으나, 실제 서버 응답 구조는 { status, message, data: {...} }
 *    → response.data.data로 접근해야 실제 유저 정보를 가져올 수 있음
 * 3. 서버는 "memberId"를 반환하지만 프론트 User 인터페이스는 "id"를 사용
 *    → memberId를 id로 매핑 필요
 *
 * 변경 내용:
 * - 엔드포인트: "/auth/me" → "/members/me" (백엔드 MemberController의 실제 경로)
 * - 응답 파싱: response.data → response.data.data (중첩된 data 구조 반영)
 * - 필드 매핑: memberId → id (프론트엔드 User 인터페이스와 일치시킴)
 */
import { apiClient } from "./instance";

export const fetchMe = async () => {
  const response = await apiClient.get("/members/me");
  const { memberId, ...rest } = response.data.data;
  return { id: memberId, ...rest };
};
