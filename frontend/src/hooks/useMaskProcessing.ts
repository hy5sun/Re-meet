import { useCallback } from 'react';
import type { MaskProcessingOptions } from '@/types/segmentation';
import { applyBlur, filterLargestComponent, applyThreshold, applyEdgeBlending} from '@/utils/canvas/maskFilters';
import { useTemporalSmoothing } from './useTemporalSmoothing';

export function useMaskProcessing(options: MaskProcessingOptions) {
  const { smoothMask, reset: resetSmoothing } = useTemporalSmoothing(options.smoothingAlpha);

  const processMask = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      maskCanvas: HTMLCanvasElement,
      width: number,
      height: number
    ) => {

      const imageData = ctx.getImageData(0, 0, width, height);
      const smoothed = smoothMask(imageData);
      ctx.putImageData(smoothed, 0, 0);

      // blur만(GPU 필터)
      if (options.enableBlur) {
        applyBlur(ctx, maskCanvas, options.blurRadius);
      }

      applyThreshold(ctx, width, height, options.threshold);

      // 1인 필터링
      if (options.enableSinglePerson) {
        filterLargestComponent(ctx, width, height);
      }
    },
    [options, smoothMask]
  );

  return { processMask, resetSmoothing };
}