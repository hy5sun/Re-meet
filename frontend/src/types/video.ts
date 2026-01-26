// 기존 types/segmentation.ts 내용을 건드리지 않고, video 관련 타입만 추가
export interface VideoCompositionConfig {
  canvasWidth: number;
  canvasHeight: number;
  foregroundWidth: number;
  foregroundHeight: number;
  foregroundX: number;
  foregroundY: number;
  targetFps?: number;
}

export interface CompositionMetrics {
  fps: number;
  avgFps: number;
  syncDiff: number;
  bgFrameDrops: number;
  fgFrameDrops: number;
  elapsed: number;
}

export type CompositionStatus = 
  | 'idle' 
  | 'loading-video' 
  | 'compositing' 
  | 'error' 
  | 'stopped';