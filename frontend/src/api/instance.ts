import axios from "axios";
import Cookies from "js-cookie"; // npm install js-cookie @types/js-cookie
import { useAuthStore } from "@/stores/useAuthStore";
import { refreshToken as refreshTokenApi } from "./authService";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "";

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`, // v1 prefix 추가
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
  withCredentials: true, // 쿠키 전송을 위해 필요
});

// Request Interceptor - Cookie에서 Token 가져오기
apiClient.interceptors.request.use(
  (config) => {
    const token = Cookies.get("accessToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response Interceptor - 401 에러 처리
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      // refreshToken 쿠키가 없으면 바로 로그아웃 및 상태 초기화만 하고, 추가 API 호출을 막는다
      const refreshToken = Cookies.get("refreshToken");
      if (!refreshToken) {
        Cookies.remove("accessToken");
        useAuthStore.getState().logout();
        return Promise.reject(error);
      }
      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token)
              originalRequest.headers["Authorization"] = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const res = await refreshTokenApi();
        const { accessToken } = res.data;
        Cookies.set("accessToken", accessToken, {
          expires: 7,
          secure: import.meta.env.PROD,
          sameSite: "strict",
        });
        useAuthStore
          .getState()
          .setAuth(accessToken, refreshToken, useAuthStore.getState().user);
        processQueue(null, accessToken);
        originalRequest.headers["Authorization"] = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (err) {
        processQueue(err, null);
        Cookies.remove("accessToken");
        useAuthStore.getState().logout();
        const currentPath = window.location.pathname;
        if (currentPath !== "/login" && currentPath !== "/") {
          window.location.href = "/login";
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);
