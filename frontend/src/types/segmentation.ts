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
  }
  
  export interface BackgroundRemovalConfig {
    inputWidth: number;
    inputHeight: number;
    outputWidth: number;
    outputHeight: number;
    maskOptions: MaskProcessingOptions;
  }