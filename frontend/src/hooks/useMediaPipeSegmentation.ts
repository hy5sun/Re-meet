import { useEffect, useRef, useCallback } from 'react';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import { SEGMENTATION_CONFIG, MEDIAPIPE_CDN } from '@/constants/segmentation';
import type { SegmentationResult } from '@/types/segmentation';

type OnResultsCallback = (results: SegmentationResult) => void;

export function useMediaPipeSegmentation(onResults: OnResultsCallback) {
  const segmenterRef = useRef<SelfieSegmentation | null>(null);
  const isInitializedRef = useRef(false);

  // MediaPipe 초기화
  useEffect(() => {
    if (isInitializedRef.current) return;

    const selfieSegmentation = new SelfieSegmentation({
      locateFile: (file) => `${MEDIAPIPE_CDN}/${file}`,
    });

    selfieSegmentation.setOptions({
      modelSelection: SEGMENTATION_CONFIG.MODEL_SELECTION,
      selfieMode: SEGMENTATION_CONFIG.SELFIE_MODE,
    });

    selfieSegmentation.onResults((results) => {
      onResults(results as SegmentationResult);
    });

    segmenterRef.current = selfieSegmentation;
    isInitializedRef.current = true;

    return () => {
      segmenterRef.current?.close();
      isInitializedRef.current = false;
    };
  }, [onResults]);

  // 프레임 전송
  const sendFrame = useCallback(async (input: HTMLCanvasElement | HTMLVideoElement) => {
    if (!segmenterRef.current) return;
    await segmenterRef.current.send({ image: input });
  }, []);

  return { sendFrame, isReady: isInitializedRef.current };
}