/**
 * PhotoBooth Zustand Store
 * 실시간 촬영 화면의 상태 관리
 */

import { create } from 'zustand';
import type { PhotoBoothState, CaptureMode, CapturedMedia, CompositionConfig } from '@/types/photobooth';

/**
 * 기본 합성 설정
 * - Canvas 전체: 1280x720 (16:9)
 * - 사용자 영상: 왼쪽에 640x720 배치
 * - AI 동반자: 오른쪽에 640x720 배치
 * - 두 사람이 나란히 서있는 구도
 */
const DEFAULT_COMPOSITION_CONFIG: CompositionConfig = {
  canvasWidth: 1280,
  canvasHeight: 720,
  
  // 사용자 (왼쪽)
  userWidth: 640,
  userHeight: 720,
  userX: 0,
  userY: 0,
  
  // AI 동반자 (오른쪽)
  companionWidth: 640,
  companionHeight: 720,
  companionX: 640,
  companionY: 0,
  
  targetFps: 30,
};

export const usePhotoBoothStore = create<PhotoBoothState>((set) => ({
  // 초기 상태
  mode: 'photo',
  isCapturing: false,
  isRecording: false,
  countdown: {
    isActive: false,
    count: 3,
  },
  capturedMedia: [],
  selectedMediaId: null,
  compositionConfig: DEFAULT_COMPOSITION_CONFIG,

  // Actions
  setMode: (mode: CaptureMode) => set({ mode }),

  startCountdown: (onComplete: () => void) => {
    // 이미 카운트다운이 진행 중이면 무시
    const currentState = usePhotoBoothStore.getState();
    if (currentState.countdown.isActive) {
      console.log('[PhotoBoothStore] 카운트다운 이미 진행 중');
      return;
    }

    set({
      countdown: {
        isActive: true,
        count: 3,
        onComplete,
      },
    });
  },

  stopCountdown: () => {
    set({
      countdown: {
        isActive: false,
        count: 3,
        onComplete: undefined,
      },
    });
  },

  addCapturedMedia: (media: CapturedMedia) => {
    set((state) => ({
      capturedMedia: [media, ...state.capturedMedia], // 최신 항목이 앞에
    }));
  },

  removeCapturedMedia: (id: string) => {
    set((state) => {
      // Blob URL 정리
      const mediaToRemove = state.capturedMedia.find((m) => m.id === id);
      if (mediaToRemove) {
        URL.revokeObjectURL(mediaToRemove.thumbnailUrl);
        URL.revokeObjectURL(mediaToRemove.downloadUrl);
      }

      return {
        capturedMedia: state.capturedMedia.filter((m) => m.id !== id),
        selectedMediaId: state.selectedMediaId === id ? null : state.selectedMediaId,
      };
    });
  },

  selectMedia: (id: string | null) => set({ selectedMediaId: id }),

  setIsRecording: (isRecording: boolean) => set({ isRecording }),

  updateCompositionConfig: (config: Partial<CompositionConfig>) => {
    set((state) => ({
      compositionConfig: {
        ...state.compositionConfig,
        ...config,
      },
    }));
  },

  clearAllMedia: () => {
    set((state) => {
      // 모든 Blob URL 정리
      state.capturedMedia.forEach((media) => {
        URL.revokeObjectURL(media.thumbnailUrl);
        URL.revokeObjectURL(media.downloadUrl);
      });

      return {
        capturedMedia: [],
        selectedMediaId: null,
      };
    });
  },
}));
