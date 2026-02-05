/**
 * [FIX] refreshToken 반환값 수정
 *
 * 변경 전 문제:
 * - refreshToken()이 AxiosResponse 전체를 반환 (login()은 response.data를 반환)
 * - 호출하는 쪽에서 일관성 없는 반환값으로 인해 파싱 오류 가능
 *
 * 변경 내용:
 * - refreshToken()도 login()과 동일하게 response.data를 반환하도록 통일
 * - 참고: 토큰 자체는 서버가 HttpOnly 쿠키(Set-Cookie)로 설정하므로
 *   응답 body에 토큰이 포함되지 않음 (@JsonIgnore)
 */
import { apiClient, publicApiClient } from "./instance";

export const login = async (email: string, password: string) => {
  const response = await apiClient.post("/auth/login", { email, password });
  return response.data;
};

export const refreshToken = async () => {
  const response = await apiClient.post("/auth/token/refresh");
  return response.data;
};

export const join = async (data: { email: string; nickname: string; password: string }) => {
  const response = await publicApiClient.post("/auth/join", data);
  return response.data;
};
