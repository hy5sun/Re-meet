/**
 * PhotoBooth 타입 정의
 * 실시간 촬영 화면에서 사용되는 모든 타입과 인터페이스
 */

/**
 * 레이어 정의
 */
export interface Layer {
  id: string;
  name: string;
  type: 'user' | 'background';
  zIndex: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/**
 * 촬영된 미디어 아이템
 */
export interface CapturedMedia {
  id: string;
  type: 'photo' | 'video';
  timestamp: number;
  blob: Blob;
  thumbnailUrl: string;
  downloadUrl: string;
  duration?: number; // 영상인 경우 재생 시간 (초)
}

/**
 * 카운트다운 상태
 */
export interface CountdownState {
  isActive: boolean;
  count: number; // 3, 2, 1, 0
  onComplete?: () => void;
}

/**
 * 촬영 모드
 */
export type CaptureMode = 'photo' | 'video';

/**
 * 합성 설정 (실시간 스트림과 AI 동반자 영상의 비율 조정)
 */
export interface CompositionConfig {
  // Canvas 전체 크기
  canvasWidth: number;
  canvasHeight: number;
  
  // 사용자 영상 크기 및 위치
  userWidth: number;
  userHeight: number;
  userX: number;
  userY: number;
  
  // AI 동반자 영상 크기 및 위치
  companionWidth: number;
  companionHeight: number;
  companionX: number;
  companionY: number;
  
  // 타겟 FPS
  targetFps: number;
}

/**
 * AI 비디오 URL 설정
 */
export interface VideoUrls {
  idleVideoUrl: string;  // 준비 자세 영상
  poseVideoUrl: string;  // 포즈 짓는 영상
}

/**
 * PhotoBooth UI 상태
 */
import type { RoomBackground } from "./background";

export interface PhotoBoothState {
  // 촬영 모드
  mode: CaptureMode;
  
  // 촬영 중 여부
  isCapturing: boolean;
  
  // 녹화 중 여부
  isRecording: boolean;
  
  // 카운트다운 상태
  countdown: CountdownState;
  
  // 촬영된 미디어 목록
  capturedMedia: CapturedMedia[];
  
  // 선택된 미디어 ID (미리보기용)
  selectedMediaId: string | null;
  
  // 합성 설정
  compositionConfig: CompositionConfig;
  
  // 레이어 설정
  layers: Layer[];
  
  // AI 비디오 URL 관리
  videoUrls: VideoUrls;
  
  // ✅ Cut 관련 상태 추가
  isCutProcessing: boolean;        // 화질 향상 처리 중 여부
  enhancedImageUrl: string | null; // 화질 향상된 이미지 URL
  latestCutUrl: string | null;     // 서버에서 받은 최신 촬영 결과 URL

  // ✅ 배경 관련 상태/액션 추가
  background: RoomBackground | null;
  setBackground: (bg: RoomBackground | null) => void;

  // Actions
  setLayers: (layers: Layer[]) => void;
  setMode: (mode: CaptureMode) => void;
  startCountdown: (onComplete: () => void) => void;
  stopCountdown: () => void;
  setCountdownValue: (count: number) => void; // ✅ 카운트다운 값만 업데이트
  addCapturedMedia: (media: CapturedMedia) => void;
  removeCapturedMedia: (id: string) => void;
  selectMedia: (id: string | null) => void;
  setIsRecording: (isRecording: boolean) => void;
  setIsCapturing: (isCapturing: boolean) => void;
  updateCompositionConfig: (config: Partial<CompositionConfig>) => void;
  clearAllMedia: () => void;
  setVideoUrls: (urls: Partial<VideoUrls>) => void;

  // ✅ Cut 관련 액션 추가
  setCutProcessing: (isProcessing: boolean) => void;
  setEnhancedImageUrl: (url: string | null) => void;
  clearEnhancedImage: () => void;
  setLatestCutUrl: (url: string | null) => void;
}

/**
 * 촬영 옵션
 */
export interface CaptureOptions {
  mode: CaptureMode;
  quality?: number; // 0.0 ~ 1.0
  videoBitrate?: number; // bps
  videoDuration?: number; // 초 (최대 녹화 시간)
}

/**
 * 다운로드 옵션
 */
export interface DownloadOptions {
  filename?: string;
  format?: 'webm' | 'png' | 'jpg';
}
