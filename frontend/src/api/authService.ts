import { apiClient } from "./instance";

// 실제 로그인 API (이메일/비밀번호 기반)
export const login = async (email: string, password: string) => {
  const response = await apiClient.post("/auth/login", { email, password });
  return response.data;
};

// 토큰 재발급
export const refreshToken = async () => {
  return apiClient.post("/auth/token/refresh");
};
