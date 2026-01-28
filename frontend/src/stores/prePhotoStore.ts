import { create } from 'zustand';

// Mock 데이터 타입 정의
export interface PrePhotoAIPartner {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
}

export interface PrePhotoUser {
  id: string;
  name: string;
  isReady: boolean;
  isHost: boolean;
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

interface PrePhotoState {
  selectedAI: PrePhotoAIPartner | null;
  users: PrePhotoUser[];
  selectedFrame: PhotoFrame | null;
  selectedBg: PhotoBackground | null;
  selectAI: (ai: PrePhotoAIPartner) => void;
  setUsers: (users: PrePhotoUser[]) => void;
  addUser: (user: PrePhotoUser) => void;
  removeUser: (userId: string) => void;
  setUserReady: (userId: string, isReady: boolean) => void;
  setFrame: (frame: PhotoFrame) => void;
  setBg: (bg: PhotoBackground) => void;
  reset: () => void;
}

export const usePrePhotoStore = create<PrePhotoState>((set) => ({
  selectedAI: null,
  users: [],
  selectedFrame: null,
  selectedBg: null,
  selectAI: (ai) => set({ selectedAI: ai }),
  setUsers: (users) => set({ users }),
  addUser: (user) =>
    set((state) => ({
      users: [...state.users, user],
    })),
  removeUser: (userId) =>
    set((state) => ({
      users: state.users.filter((user) => user.id !== userId),
    })),
  setUserReady: (userId, isReady) =>
    set((state) => ({
      users: state.users.map((user) =>
        user.id === userId ? { ...user, isReady } : user
      ),
    })),
  setFrame: (frame) => set({ selectedFrame: frame }),
  setBg: (bg) => set({ selectedBg: bg }),
  reset: () => set({ selectedAI: null, users: [], selectedFrame: null, selectedBg: null }),
}));
