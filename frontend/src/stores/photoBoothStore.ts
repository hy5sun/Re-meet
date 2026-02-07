/**
 * photoBoothStore.ts
 * PhotoBooth Zustand Store
 * 실시간 촬영 화면의 상태 관리
 */

import { create } from 'zustand';
import type { PhotoBoothState, CaptureMode, CapturedMedia, CompositionConfig, Layer } from '@/types/photobooth';

interface VideoUrls {
  idleVideoUrl: string;  // 준비 자세 영상
  poseVideoUrl: string;  // 포즈 짓는 영상
}



/**
 * 기본 합성 설정
 * - Canvas 전체: 854x480 (16:9) - 성능 최적화를 위해 크기 축소
 * - 사용자 영상: 왼쪽에 427x480 배치
 * - AI 동반자: 오른쪽에 427x480 배치
 * - 두 사람이 나란히 서있는 구도
 */
export const DEFAULT_COMPOSITION_CONFIG: CompositionConfig = {
  canvasWidth: 920,
  canvasHeight: 690,
  
  // 사용자 (왼쪽)
  userWidth: 390,
  userHeight: 480,
  userX: 0,
  userY: 190,
  
  // AI 동반자 (오른쪽)
  companionWidth: 390,
  companionHeight: 480,
  companionX: 300,
  companionY: 190,
  
  targetFps: 30,
};

/**
 * 기본 레이어 설정
 */
const DEFAULT_LAYERS: Layer[] = [
  { id: 'bg', name: 'AI 영상', type: 'background', zIndex: 1 },
  { id: 'user', name: '내 스트림', type: 'user', zIndex: 2 },
];

export const usePhotoBoothStore = create<PhotoBoothState>((set) => ({
  // 초기 상태
  background: null,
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
  layers: DEFAULT_LAYERS,
  videoUrls: {
    idleVideoUrl: '/pre_video.webm',  // 기본값: 준비 자세 영상
    poseVideoUrl: '/pose_video.webm',  // 기본값: 포즈 영상
  },
  
  // ✅ 추가된 상태들
  isCutProcessing: false,
  enhancedImageUrl: null,
  latestCutUrl: null,

  // Actions
  setBackground: (bg) => set({ background: bg }),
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

  setCountdownValue: (count: number) => {
    set((state) => ({
      countdown: {
        ...state.countdown,
        count,
      },
    }));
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

  setIsCapturing: (isCapturing: boolean) => set({ isCapturing }),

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

  setLayers: (layers: Layer[]) => {
    set({
      layers: layers.map((layer, index) => ({
        ...layer,
        zIndex: index + 1,
      })),
    });
  },

  setVideoUrls: (urls: Partial<VideoUrls>) => {
    set((state) => ({
      videoUrls: {
        ...state.videoUrls,
        ...urls,
      },
    }));
  },
  
  // ✅ 추가된 액션들
  setCutProcessing: (isProcessing: boolean) => set({ isCutProcessing: isProcessing }),
  
  setEnhancedImageUrl: (url: string | null) => set({ enhancedImageUrl: url }),
  
  clearEnhancedImage: () => set({ enhancedImageUrl: null }),
  
  setLatestCutUrl: (url: string | null) => set({ latestCutUrl: url }),
}));
