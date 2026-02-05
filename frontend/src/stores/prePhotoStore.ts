﻿﻿// src/stores/prePhotoStore.ts
// 프리포토 단계에서 선택한 AI/프레임/배경을 전역으로 보관

import { create } from "zustand";

// AI 파트너(아바타) 정보
export interface PrePhotoAIPartner {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
}

// 프레임 정보
export interface PhotoFrame {
  id: string;
  name: string;
  cuts: number;
}

// 배경 정보
export interface PhotoBackground {
  id: string;
  type: "color" | "image";
  value: string;
}

interface PrePhotoState {
  // 선택된 AI 파트너
  selectedAI: PrePhotoAIPartner | null;
  // 선택된 프레임
  selectedFrame: PhotoFrame | null;
  // 선택된 배경
  selectedBg: PhotoBackground | null;

  // Actions - 선택값 세팅
  selectAI: (ai: PrePhotoAIPartner) => void;
  setFrame: (frame: PhotoFrame) => void;
  setBg: (bg: PhotoBackground) => void;

  // Actions - 초기화
  reset: () => void;
}

export const usePrePhotoStore = create<PrePhotoState>((set) => ({
  selectedAI: null,
  selectedFrame: null,
  selectedBg: null,

  // AI 파트너 선택
  selectAI: (ai) => set({ selectedAI: ai }),
  // 프레임 선택
  setFrame: (frame) => set({ selectedFrame: frame }),
  // 배경 선택
  setBg: (bg) => set({ selectedBg: bg }),

  // 전부 초기화
  reset: () =>
    set({
      selectedAI: null,
      selectedFrame: null,
      selectedBg: null,
    }),
}));
