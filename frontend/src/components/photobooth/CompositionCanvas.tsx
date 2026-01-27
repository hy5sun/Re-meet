/**
 * CompositionCanvas Component
 * 실시간 배경 제거 + AI 동반자 영상 합성
 * 
 * VideoComposition 로직을 재사용하되, PhotoBooth용으로 최적화
 */

import React, { useRef, useState, useEffect } from 'react';
import { useBackgroundRemoval } from '@/hooks/useBackgroundRemoval';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';
import { applyEdgeBlending } from '@/utils/canvas/maskFilters';
import { SEGMENTATION_CONFIG } from '@/constants/segmentation';

interface CompositionCanvasProps {
  backgroundVideoUrl: string;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onBgRemovalReady?: (ready: boolean) => void;
  className?: string;
}

export const CompositionCanvas: React.FC<CompositionCanvasProps> = ({
  backgroundVideoUrl,
  onCanvasReady,
  onBgRemovalReady,
  className = '',
}) => {
  const { compositionConfig, countdown } = usePhotoBoothStore();
  const [isActive, setIsActive] = useState(false);
  const [fps, setFps] = useState(0);
  const [countdownValue, setCountdownValue] = useState(3);
  const onCompleteRef = useRef<(() => void) | undefined>(undefined);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs
  const bgVideoRef = useRef<HTMLVideoElement>(null);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // 렌더링 상태
  const animationIdRef = useRef<number>(0);
  const lastFrameTimeRef = useRef(0);
  const fpsHistoryRef = useRef<number[]>([]);
  const lastMetricsUpdateRef = useRef(0);
  const isProcessingFrameRef = useRef(false);

  // 더블 버퍼링
  const lastValidForegroundRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // 배경 제거 Hook
  const {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef: bgRemovalOutputRef,
    processFrame,
    reset: resetBgRemoval,
    isReady: isBgRemovalReady,
  } = useBackgroundRemoval();
  
  // countdown.onComplete를 ref에 저장
  useEffect(() => {
    onCompleteRef.current = countdown.onComplete;
  }, [countdown.onComplete]);

  // isBgRemovalReady 변경 시 콜백 호출
  useEffect(() => {
    if (onBgRemovalReady) {
      onBgRemovalReady(isBgRemovalReady);
    }
  }, [isBgRemovalReady, onBgRemovalReady]);

  // 카메라 시작
  const startCamera = async () => {
    try {
      // 기존 스트림이 있으면 먼저 중지
      if (streamRef.current) {
        console.log('[CompositionCanvas] 기존 스트림 중지');
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
      });

      streamRef.current = stream;

      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
        
        // play() 중복 호출 방지
        if (userVideoRef.current.paused) {
          try {
            await userVideoRef.current.play();
            console.log('[CompositionCanvas] 카메라 재생 시작');
          } catch (playErr) {
            // AbortError 무시 (새 로드 요청에 의한 중단)
            if ((playErr as Error).name !== 'AbortError') {
              throw playErr;
            }
            console.log('[CompositionCanvas] play() 중단됨 (무시)');
          }
        }
      }

      console.log('[CompositionCanvas] 카메라 시작 완료');
    } catch (err) {
      console.error('[CompositionCanvas] 카메라 오류:', err);
    }
  };

  // 카메라 중지
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }

    console.log('[CompositionCanvas] 카메라 중지');
  };

  // 합성 루프
  useEffect(() => {
    if (!isActive || !isBgRemovalReady) return;

    const bgVideo = bgVideoRef.current;
    const userVideo = userVideoRef.current;
    const outputCanvas = outputCanvasRef.current;
    const bgRemovalCanvas = bgRemovalOutputRef.current;

    if (!bgVideo || !userVideo || !outputCanvas || !bgRemovalCanvas) {
      return;
    }

    const ctx = outputCanvas.getContext('2d', {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) return;

    // Canvas 크기 설정
    outputCanvas.width = compositionConfig.canvasWidth;
    outputCanvas.height = compositionConfig.canvasHeight;

    // 오프스크린 Canvas 초기화
    if (!offscreenCanvasRef.current) {
      const offscreen = document.createElement('canvas');
      offscreen.width = compositionConfig.canvasWidth;
      offscreen.height = compositionConfig.canvasHeight;
      offscreenCanvasRef.current = offscreen;
    }

    // 이전 프레임 보존용 Canvas
    if (!lastValidForegroundRef.current) {
      const prevFrame = document.createElement('canvas');
      prevFrame.width = compositionConfig.userWidth;
      prevFrame.height = compositionConfig.userHeight;
      lastValidForegroundRef.current = prevFrame;
    }

    lastFrameTimeRef.current = performance.now();
    fpsHistoryRef.current = [];

    console.log('[CompositionCanvas] 합성 루프 시작');

    const compositionLoop = () => {
      if (!isActive) return;

      const now = performance.now();
      const delta = now - lastFrameTimeRef.current;

      // FPS 제한
      const frameInterval = 1000 / compositionConfig.targetFps;
      if (delta < frameInterval - 1) {
        animationIdRef.current = requestAnimationFrame(compositionLoop);
        return;
      }

      // FPS 계산 (throttle)
      if (delta > 0) {
        const currentFps = Math.round(1000 / delta);
        fpsHistoryRef.current.push(currentFps);
        if (fpsHistoryRef.current.length > 60) fpsHistoryRef.current.shift();

        if (now - lastMetricsUpdateRef.current > 500) {
          const avgFps =
            fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length;
          setFps(Math.round(avgFps));
          lastMetricsUpdateRef.current = now;
        }
      }

      lastFrameTimeRef.current = now;

      try {
        // 1. 배경 제거 (비동기)
        if (userVideo.readyState >= 2 && !isProcessingFrameRef.current) {
          isProcessingFrameRef.current = true;
          processFrame(userVideo)
            .then(() => {
              // Frame Holding
              const prevFrameCtx = lastValidForegroundRef.current?.getContext('2d');
              if (prevFrameCtx && bgRemovalCanvas && bgRemovalCanvas.width > 0) {
                prevFrameCtx.clearRect(
                  0,
                  0,
                  compositionConfig.userWidth,
                  compositionConfig.userHeight
                );
                prevFrameCtx.drawImage(
                  bgRemovalCanvas,
                  0,
                  0,
                  compositionConfig.userWidth,
                  compositionConfig.userHeight
                );
              }
            })
            .finally(() => {
              isProcessingFrameRef.current = false;
            });
        }

        // 2. 합성 렌더링 (Double Buffering)
        if (bgVideo.readyState >= 2 && offscreenCanvasRef.current) {
          const offscreenCtx = offscreenCanvasRef.current.getContext('2d');
          if (!offscreenCtx) return;

          offscreenCtx.clearRect(
            0,
            0,
            compositionConfig.canvasWidth,
            compositionConfig.canvasHeight
          );

          // AI 동반자 영상 (배경)
          offscreenCtx.globalCompositeOperation = 'source-over';
          offscreenCtx.drawImage(
            bgVideo,
            compositionConfig.companionX,
            compositionConfig.companionY,
            compositionConfig.companionWidth,
            compositionConfig.companionHeight
          );

          // 사용자 영상 (전경)
          if (lastValidForegroundRef.current && lastValidForegroundRef.current.width > 0) {
            // Edge Blending 적용 (배경 비디오와 블렌딩)
            if (SEGMENTATION_CONFIG.ENABLE_EDGE_BLENDING) {
              // 배경 영상의 사용자 영역만 추출
              const bgRegionCanvas = document.createElement('canvas');
              bgRegionCanvas.width = compositionConfig.userWidth;
              bgRegionCanvas.height = compositionConfig.userHeight;
              const bgRegionCtx = bgRegionCanvas.getContext('2d')!;
              
              bgRegionCtx.drawImage(
                bgVideo,
                compositionConfig.companionX + compositionConfig.userX,
                compositionConfig.companionY + compositionConfig.userY,
                compositionConfig.userWidth,
                compositionConfig.userHeight,
                0,
                0,
                compositionConfig.userWidth,
                compositionConfig.userHeight
              );
              
              // Edge Blending
              const fgCtx = lastValidForegroundRef.current.getContext('2d')!;
              applyEdgeBlending(
                fgCtx,
                bgRegionCtx,
                compositionConfig.userWidth,
                compositionConfig.userHeight,
                SEGMENTATION_CONFIG.EDGE_SAMPLE_RADIUS,
                SEGMENTATION_CONFIG.EDGE_BLEND_DEPTH
              );
            }
            
            offscreenCtx.globalCompositeOperation = 'source-over';
            offscreenCtx.drawImage(
              lastValidForegroundRef.current,
              compositionConfig.userX,
              compositionConfig.userY,
              compositionConfig.userWidth,
              compositionConfig.userHeight
            );
          }

          // 메인 Canvas에 복사
          ctx.clearRect(0, 0, compositionConfig.canvasWidth, compositionConfig.canvasHeight);
          ctx.drawImage(offscreenCanvasRef.current, 0, 0);
        }
      } catch (err) {
        console.error('[CompositionCanvas] 렌더링 오류:', err);
      }

      animationIdRef.current = requestAnimationFrame(compositionLoop);
    };

    compositionLoop();

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = 0;
      }
    };
  }, [isActive, isBgRemovalReady, compositionConfig, processFrame, bgRemovalOutputRef]);

  // 카운트다운 로직
  useEffect(() => {
    // 기존 interval 정리
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    if (!countdown.isActive) {
      setCountdownValue(3);
      return;
    }

    console.log('[CompositionCanvas] 카운트다운 시작');
    setCountdownValue(3);

    const intervalId = setInterval(() => {
      setCountdownValue((prev) => {
        console.log('[CompositionCanvas] 카운트다운:', prev);
        if (prev <= 1) {
          clearInterval(intervalId);
          countdownIntervalRef.current = null;
          console.log('[CompositionCanvas] 카운트다운 완료, 콜백 실행');
          // ref에 저장된 콜백 실행
          if (onCompleteRef.current) {
            setTimeout(() => {
              if (onCompleteRef.current) {
                onCompleteRef.current();
              }
            }, 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    countdownIntervalRef.current = intervalId;

    return () => {
      console.log('[CompositionCanvas] 카운트다운 cleanup');
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [countdown.isActive]);

  // 초기화
  useEffect(() => {
    let isMounted = true; // cleanup 플래그

    const init = async () => {
      if (!isMounted) return;
      
      await startCamera();

      if (!isMounted) return;

      const bgVideo = bgVideoRef.current;
      if (!bgVideo) return;

      bgVideo.src = backgroundVideoUrl;
      bgVideo.loop = true;
      bgVideo.muted = true;
      bgVideo.preload = 'auto';
      bgVideo.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        if (!isMounted) return resolve();
        bgVideo.onloadeddata = () => resolve();
        bgVideo.onerror = (err) => {
          console.warn('[CompositionCanvas] 배경 영상 로드 경고:', err);
          // 캐시 에러는 무시하고 계속 진행
          resolve();
        };
      });

      if (!isMounted) return;

      try {
        await bgVideo.play();
      } catch (playErr) {
        if ((playErr as Error).name !== 'AbortError') {
          console.error('[CompositionCanvas] 배경 영상 재생 오류:', playErr);
        }
      }

      if (!isMounted) return;

      setIsActive(true);

      // Canvas 준비 콜백
      if (outputCanvasRef.current && onCanvasReady) {
        onCanvasReady(outputCanvasRef.current);
      }
    };

    init();

    return () => {
      isMounted = false;
      setIsActive(false);
      stopCamera();
      resetBgRemoval();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgroundVideoUrl]); // onCanvasReady, resetBgRemoval 제거

  return (
    <div className={`relative ${className}`}>
      {/* 메인 출력 Canvas */}
      <canvas
        ref={outputCanvasRef}
        width={compositionConfig.canvasWidth}
        height={compositionConfig.canvasHeight}
        className="w-full h-full object-contain bg-black rounded-lg"
      />

      {/* 카운트다운 오버레이 - 오른쪽 상단 */}
      {countdown.isActive && countdownValue > 0 && (
        <div className="absolute top-8 right-8 flex items-center justify-center pointer-events-none z-20">
          <div className="relative">
            {/* 배경 구체 */}
            <div className="absolute inset-0 bg-black/40 rounded-full blur-xl"></div>
            {/* 카운트 숫자 */}
            <div className="relative text-8xl font-bold text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.5)] animate-pulse">
              {countdownValue}
            </div>
          </div>
        </div>
      )}

      {/* FPS 표시 */}
      <div className="absolute top-4 right-4 px-3 py-1.5 bg-black/70 text-white text-sm font-mono rounded">
        {fps} FPS
      </div>

      {/* MediaPipe 준비 상태 */}
      {!isBgRemovalReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p>AI 초기화 중...</p>
          </div>
        </div>
      )}

      {/* 숨겨진 요소들 */}
      <div className="hidden">
        <video ref={bgVideoRef} playsInline muted loop preload="auto" />
        <video ref={userVideoRef} playsInline muted autoPlay />
        <canvas ref={inputCanvasRef} />
        <canvas ref={maskCanvasRef} />
        <canvas ref={bgRemovalOutputRef} />
      </div>
    </div>
  );
};
