export interface SegmentationResult {
    segmentationMask: HTMLCanvasElement | ImageBitmap;
    image?: HTMLVideoElement | HTMLCanvasElement;
  }
  
  export interface SegmentationStats {
    fps: number;
    drops: number;
    processingTime: number;
  }
  
  export interface MaskProcessingOptions {
    enableBlur: boolean;
    blurRadius: number;
    enableSinglePerson: boolean;
    smoothingAlpha: number;
    threshold: number;
    enableEdgeBlending: boolean;
    edgeSampleRadius: number;
  edgeBlendDepth: number;
  }