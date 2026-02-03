import { apiClient } from "./instance";

// 로그아웃 API
export const logout = async () => {
  // access-token 쿠키는 axios 인스턴스에서 자동 전송됨
  return apiClient.post("/auth/logout");
};
