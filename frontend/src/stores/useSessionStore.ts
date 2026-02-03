// src/stores/useSessionStore.ts
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export type SessionStage = 
  | 'select-avatar'      // 아바타 선택
  | 'waiting-room'       // 대기실
  | 'select-bg'          // 배경 선택
  | 'waiting-booth'      // 촬영 대기
  | 'booth'              // 촬영
  | 'decorate'           // 꾸미기
  | 'result';            // 결과

interface SessionState {
  currentStage: SessionStage;
  roomCode: string | null;
  
  // 단계별 데이터
  selectedAvatarId?: string;  // UUID
  selectedBackgroundId?: string; // UUID (업로드된 배경)
  capturedPhotos: string[];   // base64 또는 URL
  
  // Actions
  setStage: (stage: SessionStage) => void;
  setRoomCode: (code: string) => void;
  nextStage: () => void;
  previousStage: () => void;
  setSelectedAvatar: (avatarId: string) => void;
  setSelectedBackground: (backgroundId: string) => void;
  addCapturedPhoto: (photo: string) => void;
  reset: () => void;
}

const STAGE_ORDER: SessionStage[] = [
  'select-avatar',
  'waiting-room',
  'select-bg',
  'waiting-booth',
  'booth',
  'decorate',
  'result',
];

export const useSessionStore = create<SessionState>()(
  devtools(
    persist(
      (set, get) => ({
        currentStage: 'select-avatar',
        roomCode: null,
        capturedPhotos: [],

        setStage: (stage) => {
          console.log(`📍 Stage changed: ${get().currentStage} → ${stage}`);
          set({ currentStage: stage });
        },
        
        setRoomCode: (code) => {
          console.log(`🏠 Room code set: ${code}`);
          set({ roomCode: code });
        },

        nextStage: () => {
          const currentIndex = STAGE_ORDER.indexOf(get().currentStage);
          if (currentIndex < STAGE_ORDER.length - 1) {
            const nextStage = STAGE_ORDER[currentIndex + 1];
            get().setStage(nextStage);
          }
        },

        previousStage: () => {
          const currentIndex = STAGE_ORDER.indexOf(get().currentStage);
          if (currentIndex > 0) {
            const prevStage = STAGE_ORDER[currentIndex - 1];
            get().setStage(prevStage);
          }
        },

        setSelectedAvatar: (avatarId) => {
          set({ selectedAvatarId: avatarId });
        },

        setSelectedBackground: (backgroundId) => {
          set({ selectedBackgroundId: backgroundId });
        },

        addCapturedPhoto: (photo) => {
          set((state) => ({
            capturedPhotos: [...state.capturedPhotos, photo],
          }));
        },

        reset: () => {
          set({
            currentStage: 'select-avatar',
            roomCode: null,
            selectedAvatarId: undefined,
            selectedBackgroundId: undefined,
            capturedPhotos: [],
          });
        },
      }),
      { 
        name: 'session-storage',
        partialize: (state) => ({
          currentStage: state.currentStage,
          roomCode: state.roomCode,
          selectedAvatarId: state.selectedAvatarId,
          selectedBackgroundId: state.selectedBackgroundId,
        }),
      }
    ),
    { name: 'SessionStore' }
  )
);