// src/stores/prePhotoStore.ts (삭제 예정)
// 또는 AI Partner, Frame, Background만 남기고 나머지 삭제

import { create } from 'zustand';

// ✅ 유지 (아직 백엔드 API 없는 기능들)
export interface PrePhotoAIPartner {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
}

export interface PhotoFrame {
  id: string;
  name: string;
  cuts: number;
}

export interface PhotoBackground {
  id: string;
  type: 'color' | 'image';
  value: string;
}

// ❌ 삭제 (useRoomStore의 Participant와 중복)
// export interface PrePhotoUser { ... }

interface PrePhotoState {
  // AI Partner (백엔드 연동 전까지 유지)
  selectedAI: PrePhotoAIPartner | null;
  selectAI: (ai: PrePhotoAIPartner) => void;
  
  // Frame (백엔드 연동 전까지 유지)
  selectedFrame: PhotoFrame | null;
  setFrame: (frame: PhotoFrame) => void;
  
  // Background (백엔드 연동 전까지 유지)
  selectedBg: PhotoBackground | null;
  setBg: (bg: PhotoBackground) => void;
  
  // ❌ 삭제 (useRoomStore로 대체)
  // users: PrePhotoUser[];
  // setUsers, addUser, removeUser, setUserReady 등
  
  reset: () => void;
}

export const usePrePhotoStore = create<PrePhotoState>((set) => ({
  selectedAI: null,
  selectedFrame: null,
  selectedBg: null,
  
  selectAI: (ai) => set({ selectedAI: ai }),
  setFrame: (frame) => set({ selectedFrame: frame }),
  setBg: (bg) => set({ selectedBg: bg }),
  
  reset: () => set({ 
    selectedAI: null, 
    selectedFrame: null, 
    selectedBg: null 
  }),
}));