/**
 * [FIX] 새로고침 시 로그아웃 문제 수정 - axios 인스턴스 전면 재구성
 *
 * 변경 전 문제:
 * 1. js-cookie로 HttpOnly 쿠키(access_token)를 읽으려 해서 항상 undefined 반환
 * 2. Authorization 헤더에 "Bearer undefined"가 들어가 인증 실패
 * 3. 토큰 갱신 시 동일한 apiClient를 사용해 401 무한루프 발생 가능
 *
 * 변경 내용:
 * - js-cookie import 및 Authorization 헤더 주입(request interceptor) 완전 제거
 * - withCredentials: true로 브라우저가 HttpOnly 쿠키를 자동 전송하도록 변경
 * - refreshClient(인터셉터 없는 별도 인스턴스) 추가하여 무한루프 방지
 * - 토큰 갱신 실패 시 zustand store 직접 초기화 + 홈으로 리다이렉트
 */
import axios from "axios";
import { useAuthStore } from "@/stores/useAuthStore";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
  withCredentials: true, // [FIX] HttpOnly 쿠키 자동 전송 (Authorization 헤더 대신)
});

// 인증이 필요 없는(익명) 요청용 인스턴스
export const publicApiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// [FIX] 토큰 갱신 전용 인스턴스 (인터셉터 없음 → 401 무한루프 방지)
const refreshClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
  withCredentials: true,
});

// Response Interceptor - 401 에러 시 자동 토큰 갱신
let isRefreshing = false;
let failedQueue: { resolve: (value?: unknown) => void; reject: (reason?: unknown) => void }[] = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => apiClient(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // refreshClient 사용: 인터셉터 없어서 401 무한루프 방지
        // 서버가 HttpOnly 쿠키(refresh_token)를 자동으로 읽고 새 access_token 쿠키를 설정
        await refreshClient.post("/auth/token/refresh");
        processQueue(null);
        return apiClient(originalRequest);
      } catch (err) {
        processQueue(err);
        useAuthStore.setState({
          isAuthenticated: false,
          user: null,
          error: null,
        });
        const currentPath = window.location.pathname;
        if (currentPath !== "/" && currentPath !== "/login") {
          window.location.href = "/";
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
