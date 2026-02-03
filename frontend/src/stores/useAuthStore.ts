import { create } from "zustand";
import { devtools } from "zustand/middleware";
import Cookies from "js-cookie";
import { logout as logoutApi } from "../api/logoutService";
import { login } from "../api/authService";

interface User {
  id: string; // UUID
  nickname: string;
  email?: string;
  profileImage?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  accessToken: string | null;
  refreshToken: string | null;

  // Actions
  setAuth: (accessToken: string, refreshToken: string, user: User) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getToken: () => string | null;
  hasValidToken: () => boolean;
  login: (email: string, password: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    (set) => ({
      isAuthenticated: !!Cookies.get("accessToken"),
      user: null,
      isLoading: false,
      error: null,
      accessToken: Cookies.get("accessToken") || null,
      refreshToken: Cookies.get("refreshToken") || null,

      setAuth: (accessToken, refreshToken, user) => {
        Cookies.set("accessToken", accessToken, {
          expires: 7,
          secure: import.meta.env.PROD,
          sameSite: "strict",
        });
        Cookies.set("refreshToken", refreshToken, {
          expires: 14,
          secure: import.meta.env.PROD,
          sameSite: "strict",
        });
        set({
          isAuthenticated: true,
          user,
          accessToken,
          refreshToken,
          error: null,
        });
      },

      logout: async () => {
        const accessToken = Cookies.get("accessToken");
        const refreshToken = Cookies.get("refreshToken");
        // 토큰이 하나라도 있으면 서버에 logout 요청, 없으면 바로 상태만 초기화
        if (accessToken || refreshToken) {
          try {
            await logoutApi();
          } catch (error) {
            // 401 등 에러 무시하고 상태만 초기화
          }
        }
        Cookies.remove("accessToken");
        Cookies.remove("refreshToken");
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
          refreshToken: null,
          error: null,
        });
        import("./useRoomStore").then(({ useRoomStore }) => {
          useRoomStore.getState().reset();
        });
        import("./useSessionStore").then(({ useSessionStore }) => {
          useSessionStore.getState().reset();
        });
        import("./useWebRTCStore").then(({ useWebRTCStore }) => {
          useWebRTCStore.getState().leaveRoom?.();
        });
      },

      setUser: (user) => set({ user }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),

      getToken: () => Cookies.get("accessToken") || null,
      hasValidToken: () => !!Cookies.get("accessToken"),

      // 실제 로그인 API 호출
      // 실제 로그인 API 호출 (이메일/비밀번호 기반)
      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await login(email, password);
          // 서버 응답 구조: { status, message, data: { accessToken, refreshToken, ...user } }
          const { accessToken, refreshToken, ...user } = response.data;
          Cookies.set("accessToken", accessToken, {
            expires: 7,
            secure: import.meta.env.PROD,
            sameSite: "strict",
          });
          Cookies.set("refreshToken", refreshToken, {
            expires: 14,
            secure: import.meta.env.PROD,
            sameSite: "strict",
          });
          set({
            isAuthenticated: true,
            user,
            accessToken,
            refreshToken,
            error: null,
            isLoading: false,
          });
        } catch (error: any) {
          set({
            isLoading: false,
            error: error?.response?.data?.message || "로그인 실패",
          });
          throw error;
        }
      },
    }),
    { name: "AuthStore" },
  ),
);
