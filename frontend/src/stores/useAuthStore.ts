/**
 * [FIX] 인증 상태 관리 스토어 전면 수정
 *
 * 변경 전 문제:
 * 1. js-cookie로 accessToken/refreshToken을 state에 저장하고 읽으려 했으나,
 *    서버가 HttpOnly 쿠키(access_token, refresh_token)로 토큰을 설정하기 때문에
 *    JavaScript에서 읽을 수 없음 → 항상 undefined  
 * 2. 새로고침 시 zustand state가 초기화되어 isAuthenticated=false로 돌아감
 *    → 로그인 상태가 유지되지 않음
 * 3. 쿠키 이름도 불일치: 프론트(accessToken, camelCase) vs 서버(access_token, snake_case)
 *
 * 변경 내용:
 * - js-cookie import 및 관련 state(accessToken, refreshToken, setAuth, getToken 등) 완전 제거
 * - zustand persist 미들웨어 추가: isAuthenticated, user를 localStorage에 저장
 *   → 새로고침해도 localStorage에서 인증 상태 복원됨
 * - 토큰 관리는 전적으로 서버의 HttpOnly 쿠키에 위임
 *   (프론트에서 토큰을 직접 다루지 않음)
 * - 로그인 응답에서 user 정보만 추출 (토큰은 @JsonIgnore로 body에 미포함)
 */
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { logout as logoutApi } from "../api/logoutService";
import { login } from "../api/authService";
import { updateMyProfile, withdrawMember } from "../api/meService"; // [추가]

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

  // Actions
  logout: () => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (email: string, password: string) => Promise<void>;

  updateProfile: (data: { nickname: string }) => Promise<void>;
  withdraw: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    // [FIX] persist 미들웨어: 새로고침해도 localStorage에서 인증 상태 복원
    persist(
      (set, get) => ({
        isAuthenticated: false,
        user: null,
        isLoading: false,
        error: null,

        logout: async () => {
          try {
            await logoutApi();
          } catch (error) {
            // 401 등 에러 무시하고 상태만 초기화
          }
          set({
            isAuthenticated: false,
            user: null,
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

        setUser: (user) => set({ user, isAuthenticated: true }),
        setLoading: (loading) => set({ isLoading: loading }),
        setError: (error) => set({ error }),

        // 로그인 API 호출 (이메일/비밀번호 기반)
        // 토큰은 서버가 HttpOnly 쿠키로 자동 설정
        login: async (email: string, password: string) => {
          set({ isLoading: true, error: null });
          try {
            const response = await login(email, password);
            // 서버 응답: { status, message, data: { id, email, nickname } }
            // accessToken/refreshToken은 @JsonIgnore → body에 미포함
            const user = response.data;
            set({
              isAuthenticated: true,
              user: { id: user.id, nickname: user.nickname, email: user.email },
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
        // 마이페이지 회원 정보 수정 액션
        updateProfile: async (data) => {
          set({ isLoading: true, error: null });
          try {
            const response = await updateMyProfile(data);
            // 서버에서 반환된 최신 유저 정보로 상태 업데이트
            const updatedUser = response.data; 
            
            set({ user: updatedUser, isLoading: false });
          } catch (error: any) {
            set({ isLoading: false, error: error?.response?.data?.message || "정보 수정 실패" });
            throw error;
          }
        },
        
        // 마이페이지 회원 탈퇴 액션
        // 회원 탈퇴 액션
        withdraw: async () => {
          set({ isLoading: true, error: null });
          try {
            await withdrawMember();

            await get().logout();

            window.location.href = "/";
  
          } catch (error: any) {
            set({ isLoading: false, error: error?.response?.data?.message || "회원 탈퇴 실패" });
            throw error;
          }
        },
      }),
      {
        name: "auth-storage", // localStorage key 이름
        // [FIX] isAuthenticated와 user만 저장 (isLoading, error는 저장 불필요)
        partialize: (state) => ({
          isAuthenticated: state.isAuthenticated,
          user: state.user,
        }),
      }
    ),
    { name: "AuthStore" },
  ),
);
