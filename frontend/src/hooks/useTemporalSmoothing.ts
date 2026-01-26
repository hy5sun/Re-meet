import { useRef } from 'react';
import { SEGMENTATION_CONFIG } from '@/constants/segmentation';

export function useTemporalSmoothing(alpha: number = SEGMENTATION_CONFIG.SMOOTHING_ALPHA) {
  const prevMaskRef = useRef<ImageData | null>(null);

  const smoothMask = (
    currentMaskData: ImageData,
    ctx: CanvasRenderingContext2D
  ): ImageData => {
    if (alpha === 0) return currentMaskData;
  
    if (!prevMaskRef.current) {
      prevMaskRef.current = new ImageData(
        new Uint8ClampedArray(currentMaskData.data),
        currentMaskData.width,
        currentMaskData.height
      );
      return currentMaskData;
    }
  
    const curr = currentMaskData.data;
    const prev = prevMaskRef.current.data;
  
    for (let i = 0; i < curr.length; i += 4) {
      const a = i + 3;
      curr[a] = curr[a] * (1 - alpha) + prev[a] * alpha;
    }
  
    prevMaskRef.current = new ImageData(
      new Uint8ClampedArray(curr),
      currentMaskData.width,
      currentMaskData.height
    );
  
    return currentMaskData;
  };  

  const reset = () => {
    prevMaskRef.current = null;
  };

  return { smoothMask, reset };
}