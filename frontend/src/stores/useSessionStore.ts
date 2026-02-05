﻿﻿// src/stores/useSessionStore.ts
// 단계 이동과 선택값(아바타/영상/배경)을 세션에 보관

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

export type SessionStage =
  | "select-avatar" // 아바타 선택
  | "waiting-room" // 대기실
  | "select-bg" // 배경 선택
  | "waiting-booth" // 촬영 준비 대기
  | "booth" // 촬영
  | "decorate" // 꾸미기
  | "result"; // 결과

interface SessionState {
  // 현재 단계
  currentStage: SessionStage;
  // 방 코드
  roomCode: string | null;

  // 선택값
  selectedAvatarId?: string; // UUID
  selectedAvatarVideoId?: string; // UUID
  selectedBackgroundId?: string; // UUID
  capturedPhotos: string[]; // base64 또는 URL

  // Actions
  setStage: (stage: SessionStage) => void;
  setRoomCode: (code: string) => void;
  nextStage: () => void;
  previousStage: () => void;
  setSelectedAvatar: (avatarId: string) => void;
  setSelectedAvatarVideo: (videoId: string) => void;
  setSelectedBackground: (backgroundId: string) => void;
  addCapturedPhoto: (photo: string) => void;
  reset: () => void;
}

// 단계 순서 (select-avatar부터 순차 이동)
const STAGE_ORDER: SessionStage[] = [
  "select-avatar",
  "waiting-room",
  "select-bg",
  "waiting-booth",
  "booth",
  "decorate",
  "result",
];

export const useSessionStore = create<SessionState>()(
  devtools(
    persist(
      (set, get) => ({
        currentStage: "select-avatar",
        roomCode: null,
        capturedPhotos: [],

        // 단계 변경
        setStage: (stage) => {
          console.log(
            `[SessionStore] setStage: ${get().currentStage} -> ${stage}`
          );
          set({ currentStage: stage });
        },

        // 방 코드 저장
        setRoomCode: (code) => {
          console.log(`[SessionStore] setRoomCode: ${code}`);
          set({ roomCode: code });
        },

        // 다음 단계로 이동
        nextStage: () => {
          const current = get().currentStage;
          const currentIndex = STAGE_ORDER.indexOf(current);

          if (currentIndex !== -1 && currentIndex < STAGE_ORDER.length - 1) {
            const nextStage = STAGE_ORDER[currentIndex + 1];
            get().setStage(nextStage);
          }
        },

        // 이전 단계로 이동
        previousStage: () => {
          const current = get().currentStage;
          const currentIndex = STAGE_ORDER.indexOf(current);
          if (currentIndex > 0) {
            const prevStage = STAGE_ORDER[currentIndex - 1];
            get().setStage(prevStage);
          }
        },

        // 아바타 선택
        setSelectedAvatar: (avatarId) => {
          set({ selectedAvatarId: avatarId });
        },

        // 아바타 영상(버전) 선택
        setSelectedAvatarVideo: (videoId) => {
          set({ selectedAvatarVideoId: videoId });
        },

        // 배경 선택
        setSelectedBackground: (backgroundId) => {
          set({ selectedBackgroundId: backgroundId });
        },

        // 촬영 결과 누적
        addCapturedPhoto: (photo) => {
          set((state) => ({
            capturedPhotos: [...state.capturedPhotos, photo],
          }));
        },

        // 세션 초기화
        reset: () => {
          set({
            currentStage: "select-avatar",
            roomCode: null,
            selectedAvatarId: undefined,
            selectedAvatarVideoId: undefined,
            selectedBackgroundId: undefined,
            capturedPhotos: [],
          });
        },
      }),
      {
        name: "session-storage",
        // 새로고침 후 복구할 핵심 필드만 저장
        partialize: (state) => ({
          currentStage: state.currentStage,
          roomCode: state.roomCode,
          selectedAvatarId: state.selectedAvatarId,
          selectedAvatarVideoId: state.selectedAvatarVideoId,
          selectedBackgroundId: state.selectedBackgroundId,
        }),
      }
    ),
    { name: "SessionStore" }
  )
);
