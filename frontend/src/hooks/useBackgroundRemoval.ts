import { useRef, useCallback, useState, useEffect } from 'react';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import { useMaskProcessing } from '@/hooks/useMaskProcessing';
import { SEGMENTATION_CONFIG, MEDIAPIPE_CDN } from '@/constants/segmentation';

export function useBackgroundRemoval() {
  const [isReady, setIsReady] = useState(false);

  const inputCanvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);

  const segmenterRef = useRef<SelfieSegmentation | null>(null);
  const isProcessingRef = useRef(false);
  
  // ✅ 추가: 프레임 처리가 완료되었음을 알리는 콜백용 Ref
  const resolveFrameRef = useRef<((value: boolean) => void) | null>(null);

  const { processMask, resetSmoothing } = useMaskProcessing({
    enableBlur: true,
    blurRadius: SEGMENTATION_CONFIG.BLUR_RADIUS,
    enableSinglePerson: false,
    smoothingAlpha: SEGMENTATION_CONFIG.SMOOTHING_ALPHA,
    threshold: SEGMENTATION_CONFIG.THRESHOLD,
    enableEdgeBlending: SEGMENTATION_CONFIG.ENABLE_EDGE_BLENDING,
    edgeSampleRadius: SEGMENTATION_CONFIG.EDGE_SAMPLE_RADIUS,
    edgeBlendDepth: SEGMENTATION_CONFIG.EDGE_BLEND_DEPTH,
  });

  const processMaskRef = useRef(processMask);
  useEffect(() => {
    processMaskRef.current = processMask;
  }, [processMask]);

  /**
   * MediaPipe 결과 처리
   */
  const handleSegmentationResults = useCallback((results: any) => {
    if (!results.segmentationMask || !results.image) {
      isProcessingRef.current = false;
      if (resolveFrameRef.current) resolveFrameRef.current(false);
      return;
    }

    const maskCanvas = maskCanvasRef.current;
    const outputCanvas = outputCanvasRef.current;
    if (!maskCanvas || !outputCanvas) {
      isProcessingRef.current = false;
      if (resolveFrameRef.current) resolveFrameRef.current(false);
      return;
    }

    const WIDTH = SEGMENTATION_CONFIG.OUTPUT_WIDTH;
    const HEIGHT = SEGMENTATION_CONFIG.OUTPUT_HEIGHT;

    if (outputCanvas.width !== WIDTH) {
      maskCanvas.width = WIDTH;
      maskCanvas.height = HEIGHT;
      outputCanvas.width = WIDTH;
      outputCanvas.height = HEIGHT;
    }

    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    const outCtx = outputCanvas.getContext('2d', { alpha: true });
    
    if (!maskCtx || !outCtx) {
      isProcessingRef.current = false;
      if (resolveFrameRef.current) resolveFrameRef.current(false);
      return;
    }

    // 1. 원본 마스크 그리기
    maskCtx.clearRect(0, 0, WIDTH, HEIGHT);
    maskCtx.drawImage(results.segmentationMask, 0, 0, WIDTH, HEIGHT);

    // 2. Studio Effect (Brightness/Contrast)
    // ✅ 팁: 크로마키 전송 시 경계선의 녹색 번짐을 줄이기 위해 대비(Contrast)를 약간 더 강하게 주면 좋습니다.
    maskCtx.filter = `brightness(${SEGMENTATION_CONFIG.BRIGHTNESS}%) contrast(${SEGMENTATION_CONFIG.CONTRAST}%) saturate(0%)`;
    maskCtx.drawImage(maskCanvas, 0, 0);
    maskCtx.filter = 'none';

    // 3. Temporal smoothing + Blur
    processMaskRef.current(maskCtx, maskCanvas, WIDTH, HEIGHT);

    // 4. 최종 합성 (투명 배경)
    outCtx.clearRect(0, 0, WIDTH, HEIGHT);
    outCtx.globalCompositeOperation = 'source-over';
    outCtx.drawImage(results.image, 0, 0, WIDTH, HEIGHT);
    outCtx.globalCompositeOperation = 'destination-in';
    outCtx.drawImage(maskCanvas, 0, 0);
    outCtx.globalCompositeOperation = 'source-over';

    isProcessingRef.current = false;
    
    // ✅ 처리가 끝났음을 알림
    if (resolveFrameRef.current) {
      resolveFrameRef.current(true);
      resolveFrameRef.current = null;
    }
  }, []);

  /**
   * MediaPipe 초기화
   */
  useEffect(() => {
    console.log('[useBackgroundRemoval] Starting initialization...');

    const segmenter = new SelfieSegmentation({
      locateFile: (file) => `${MEDIAPIPE_CDN}/${file}`,
    });

    segmenter.setOptions({
      modelSelection: SEGMENTATION_CONFIG.MODEL_SELECTION,
      selfieMode: SEGMENTATION_CONFIG.SELFIE_MODE,
    });

    segmenter.onResults(handleSegmentationResults);
    segmenterRef.current = segmenter;
    setIsReady(true);
    console.log('[useBackgroundRemoval] ✅ Ready!');

    return () => {
      console.log('[useBackgroundRemoval] Cleanup started');
      setIsReady(false);
      try {
        segmenter.close();
        console.log('[useBackgroundRemoval] MediaPipe closed');
      } catch (e) {
        console.warn('[useBackgroundRemoval] Close error (ignored):', e);
      }
      segmenterRef.current = null;
      console.log('[useBackgroundRemoval] Cleanup completed');
    };
  }, [handleSegmentationResults]);

  /**
   * 프레임 처리
   * ✅ 수정 사항: Promise를 반환하여 CompositionCanvas가 처리가 끝날 때까지 기다릴 수 있게 함
   */
  const processFrame = useCallback(async (video: HTMLVideoElement): Promise<boolean> => {
    if (
      !segmenterRef.current ||
      !isReady ||
      !inputCanvasRef.current ||
      isProcessingRef.current
    ) {
      return false;
    }

    return new Promise(async (resolve) => {
      isProcessingRef.current = true;
      resolveFrameRef.current = resolve; // 결과 콜백에서 resolve를 호출하도록 설정

      const inputCanvas = inputCanvasRef.current;
      const ctx = inputCanvas.getContext('2d');
      if (!ctx) {
        isProcessingRef.current = false;
        resolve(false);
        return;
      }

      const WIDTH = SEGMENTATION_CONFIG.INPUT_WIDTH;
      const HEIGHT = SEGMENTATION_CONFIG.INPUT_HEIGHT;

      if (inputCanvas.width !== WIDTH) {
        inputCanvas.width = WIDTH;
        inputCanvas.height = HEIGHT;
      }

      ctx.drawImage(video, 0, 0, WIDTH, HEIGHT);

      try {
        await segmenterRef.current!.send({ image: inputCanvas });
      } catch (e) {
        console.error('[MediaPipe send error]', e);
        isProcessingRef.current = false;
        resolve(false);
      }
    });
  }, [isReady]);

  return {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef,
    processFrame,
    reset: resetSmoothing,
    isReady,
  };
}