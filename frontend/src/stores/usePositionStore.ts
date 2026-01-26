import { create } from 'zustand';

interface PositionState {
  myPos: { x: number; y: number };
  setMyPos: (x: number, y: number) => void;
}

export const usePositionStore = create<PositionState>((set) => ({
  myPos: { x: window.innerWidth - 200, y: window.innerHeight - 150 }, // 초기 위치: 우측 하단 근처 (동적)
  setMyPos: (x, y) => set({ myPos: { x, y } }),
}));