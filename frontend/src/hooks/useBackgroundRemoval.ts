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

  /**
   * MediaPipe 결과 처리
   */
  const processMaskRef = useRef(processMask);
  
  useEffect(() => {
    processMaskRef.current = processMask;
  }, [processMask]);

  const handleSegmentationResults = useCallback((results: any) => {

    if (!results.segmentationMask || !results.image) {
      isProcessingRef.current = false;
      return;
    }

    const maskCanvas = maskCanvasRef.current;
    const outputCanvas = outputCanvasRef.current;
    if (!maskCanvas || !outputCanvas) {
      isProcessingRef.current = false;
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
    const outCtx = outputCanvas.getContext('2d');
    if (!maskCtx || !outCtx) {
      isProcessingRef.current = false;
      return;
    }

    // ===== 마스크 처리 파이프라인 =====
    
    // 1. 원본 마스크 그리기
    maskCtx.clearRect(0, 0, WIDTH, HEIGHT);
    maskCtx.drawImage(results.segmentationMask, 0, 0, WIDTH, HEIGHT);

    // 2. Studio Effect: brightness + contrast (핵심!)
    // - brightness(200%): 손/머리카락 같은 낮은 confidence 영역 부스팅
    // - contrast(200%): 배경 노이즈 제거, 사람만 남김
    maskCtx.filter = `brightness(${SEGMENTATION_CONFIG.BRIGHTNESS}%) contrast(${SEGMENTATION_CONFIG.CONTRAST}%) saturate(0%)`;
    maskCtx.drawImage(maskCanvas, 0, 0);
    maskCtx.filter = 'none';

    // 3. Temporal smoothing + Blur
    processMaskRef.current(maskCtx, maskCanvas, WIDTH, HEIGHT);

    // ===== 최종 합성 =====
    
    outCtx.clearRect(0, 0, WIDTH, HEIGHT);

    // 마스크 먼저 그리기
    outCtx.globalCompositeOperation = 'source-over';
    outCtx.drawImage(maskCanvas, 0, 0);

    // 사람 합성 (마스크 영역에만)
    outCtx.globalCompositeOperation = 'source-in';
    outCtx.drawImage(results.image, 0, 0, WIDTH, HEIGHT);

    outCtx.globalCompositeOperation = 'source-over';

    isProcessingRef.current = false;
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

    // 즉시 준비 상태로 전환 (initialize 사용하지 않음)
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
  }, []); // 의존성 배열 비움 - 한 번만 실행

  /**
   * 프레임 처리
   */
  const processFrame = useCallback(async (video: HTMLVideoElement) => {
    if (
      !segmenterRef.current ||
      !isReady ||
      !inputCanvasRef.current ||
      isProcessingRef.current
    ) {
      return;
    }

    isProcessingRef.current = true;

    const inputCanvas = inputCanvasRef.current;
    const ctx = inputCanvas.getContext('2d');
    if (!ctx) {
      isProcessingRef.current = false;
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
      if (segmenterRef.current) {
        await segmenterRef.current.send({ image: inputCanvas });
      }
    } catch (e) {
      console.error('[MediaPipe send error]', e);
      isProcessingRef.current = false;
    }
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