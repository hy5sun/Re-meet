import { useRef, useCallback, useEffect } from "react";
import type { VideoCompositionConfig, CompositionMetrics } from "@/types/video";

/**
 * 기존 배경 제거 Canvas와 webm 영상을 합성하는 Hook
 *
 * 사용법:
 * 1. useBackgroundRemoval로 배경 제거된 Canvas 생성
 * 2. 이 Hook으로 배경 제거 Canvas + webm 영상 합성
 * 3. 합성된 결과는 outputCanvas에 그려짐
 */
export const useVideoComposition = (config: VideoCompositionConfig) => {
  const {
    canvasWidth,
    canvasHeight,
    foregroundWidth,
    foregroundHeight,
    foregroundX,
    foregroundY,
    targetFps = 30,
  } = config;

  // 합성 출력 Canvas ref (컴포넌트에서 전달받음)
  const outputCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // 입력 소스 refs
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null); // 배경 제거된 Canvas

  // 렌더링 상태
  const stateRef = useRef({
    isRunning: false,
    animationId: 0,
    startTime: 0,
    lastFrameTime: 0,
    frameCount: 0,
    fpsHistory: [] as number[],
    last30sLog: 0,
  });

  // 동기화 추적
  const syncRef = useRef({
    bgTimestamp: 0,
    bgFrameCount: 0,
    bgDrops: 0,
  });

  // 메트릭 콜백
  const metricsCallbackRef = useRef<
    ((metrics: CompositionMetrics) => void) | null
  >(null);

  // requestVideoFrameCallback 설정
  const setupFrameCallback = useCallback(() => {
    const bgVideo = bgVideoRef.current;
    if (
      !bgVideo ||
      !("requestVideoFrameCallback" in HTMLVideoElement.prototype)
    ) {
      return;
    }

    const trackFrame = (now: number) => {
      syncRef.current.bgTimestamp = now;
      if (stateRef.current.isRunning) {
        (bgVideo as any).requestVideoFrameCallback(trackFrame);
      }
    };

    (bgVideo as any).requestVideoFrameCallback(trackFrame);
  }, []);

  // 메인 합성 루프
  const compositionLoop = useCallback(() => {
    const state = stateRef.current;
    if (!state.isRunning) return;

    const ctx = ctxRef.current;
    const bgVideo = bgVideoRef.current;
    const fgCanvas = fgCanvasRef.current;

    if (!ctx || !bgVideo || !fgCanvas) {
      state.animationId = requestAnimationFrame(compositionLoop);
      return;
    }

    const now = performance.now();
    const delta = now - state.lastFrameTime;

    // FPS 제한
    const frameInterval = 1000 / targetFps;
    if (delta < frameInterval - 1) {
      state.animationId = requestAnimationFrame(compositionLoop);
      return;
    }

    // FPS 계산
    if (delta > 0) {
      const fps = Math.round(1000 / delta);
      state.fpsHistory.push(fps);
      if (state.fpsHistory.length > 60) state.fpsHistory.shift();
    }

    state.lastFrameTime = now;
    state.frameCount++;

    // 배경 영상 준비 확인
    if (bgVideo.readyState < 2) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      state.animationId = requestAnimationFrame(compositionLoop);
      return;
    }

    try {
      // ===== 합성 렌더링 =====

      // 1. 배경 영상 그리기 (전체 화면)
      ctx.drawImage(bgVideo, 0, 0, canvasWidth, canvasHeight);

      // 2. 전경 그리기 (배경 제거된 Canvas)
      // fgCanvas는 이미 투명 배경(RGBA)으로 처리된 상태
      ctx.drawImage(
        fgCanvas,
        foregroundX,
        foregroundY,
        foregroundWidth,
        foregroundHeight,
      );
    } catch (err) {
      console.error("[VideoComposition] 렌더링 오류:", err);
    }

    // 프레임 드롭 측정
    try {
      const quality = (bgVideo as any).getVideoPlaybackQuality?.();
      if (quality && syncRef.current.bgFrameCount > 0) {
        const dropped =
          quality.totalVideoFrames - syncRef.current.bgFrameCount - 1;
        if (dropped > 0) syncRef.current.bgDrops += dropped;
        syncRef.current.bgFrameCount = quality.totalVideoFrames;
      }
    } catch (err) {
      // getVideoPlaybackQuality 미지원
    }

    // 30초마다 메트릭 보고
    const elapsed = Math.floor((now - state.startTime) / 1000);
    if (elapsed > 0 && elapsed % 30 === 0 && elapsed !== state.last30sLog) {
      state.last30sLog = elapsed;

      const avgFps =
        state.fpsHistory.length > 0
          ? Math.round(
              state.fpsHistory.reduce((a, b) => a + b, 0) /
                state.fpsHistory.length,
            )
          : 0;

      const metrics: CompositionMetrics = {
        fps: state.fpsHistory[state.fpsHistory.length - 1] || 0,
        avgFps,
        syncDiff: 0, // 전경은 rAF 기반이므로 별도 추적 불필요
        bgFrameDrops: syncRef.current.bgDrops,
        fgFrameDrops: 0,
        elapsed,
      };

      console.log("[30s Composition Metrics]", metrics);

      if (metricsCallbackRef.current) {
        metricsCallbackRef.current(metrics);
      }
    }

    state.animationId = requestAnimationFrame(compositionLoop);
  }, [
    canvasWidth,
    canvasHeight,
    foregroundX,
    foregroundY,
    foregroundWidth,
    foregroundHeight,
    targetFps,
  ]);

  // 합성 시작
  const startComposition = useCallback(
    async (
      backgroundVideo: HTMLVideoElement,
      foregroundCanvas: HTMLCanvasElement,
      outputCanvas: HTMLCanvasElement,
    ) => {
      // 참조 저장
      bgVideoRef.current = backgroundVideo;
      fgCanvasRef.current = foregroundCanvas;
      outputCanvasRef.current = outputCanvas;

      // Canvas context 초기화
      const ctx = outputCanvas.getContext("2d", {
        alpha: false,
        desynchronized: true,
      });

      if (!ctx) {
        throw new Error("Canvas context 초기화 실패");
      }

      ctxRef.current = ctx;

      // Canvas 크기 설정
      outputCanvas.width = canvasWidth;
      outputCanvas.height = canvasHeight;

      // 배경 영상 재생
      try {
        await backgroundVideo.play();
      } catch (err) {
        console.error("배경 영상 재생 실패:", err);
        throw err;
      }

      // 상태 초기화
      const state = stateRef.current;
      state.isRunning = true;
      state.startTime = performance.now();
      state.lastFrameTime = state.startTime;
      state.frameCount = 0;
      state.fpsHistory = [];
      state.last30sLog = 0;

      const sync = syncRef.current;
      sync.bgTimestamp = 0;
      sync.bgFrameCount = 0;
      sync.bgDrops = 0;

      // requestVideoFrameCallback 등록
      setupFrameCallback();

      // 합성 루프 시작
      compositionLoop();

      console.log("[VideoComposition] Started");
    },
    [canvasWidth, canvasHeight, setupFrameCallback, compositionLoop],
  );

  // 합성 중지
  const stopComposition = useCallback(() => {
    const state = stateRef.current;
    state.isRunning = false;

    if (state.animationId) {
      cancelAnimationFrame(state.animationId);
      state.animationId = 0;
    }

    bgVideoRef.current?.pause();

    const ctx = ctxRef.current;
    if (ctx) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    console.log("[VideoComposition] Stopped");
  }, [canvasWidth, canvasHeight]);

  // 메트릭 콜백 등록
  const onMetrics = useCallback(
    (callback: (metrics: CompositionMetrics) => void) => {
      metricsCallbackRef.current = callback;
    },
    [],
  );

  // MediaRecorder용 스트림 가져오기
  const getCaptureStream = useCallback(
    (frameRate?: number): MediaStream | null => {
      if (!outputCanvasRef.current) return null;
      return outputCanvasRef.current.captureStream(frameRate || targetFps);
    },
    [targetFps],
  );

  // Cleanup
  useEffect(() => {
    return () => {
      stopComposition();
    };
  }, [stopComposition]);

  return {
    startComposition,
    stopComposition,
    onMetrics,
    getCaptureStream,
    isRunning: () => stateRef.current.isRunning,
  };
};
