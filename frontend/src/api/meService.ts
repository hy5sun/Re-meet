import { apiClient } from "./instance";

// 내 정보 조회 (토큰 기반)
export const fetchMe = async () => {
  const response = await apiClient.get("/auth/me");
  return response.data;
};
