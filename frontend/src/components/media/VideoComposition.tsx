import React, { useRef, useState, useEffect } from 'react';
import { useBackgroundRemoval } from '../../hooks/useBackgroundRemoval';
import type { CompositionMetrics, CompositionStatus } from '../../types/video';

interface VideoCompositionProps {
  backgroundVideoUrl: "/final_video.webm";
  onRecordingReady?: (stream: MediaStream) => void;
  className?: string;
}

export const VideoComposition: React.FC<VideoCompositionProps> = ({
  backgroundVideoUrl,
  onRecordingReady,
  className = '',
}) => {
  // === Canvas 설정 ===
  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const FG_WIDTH = 320;
  const FG_HEIGHT = 240;
  const MARGIN = 20;
  const TARGET_FPS = 30;

  // === 상태 ===
  const [status, setStatus] = useState<CompositionStatus>('idle');
  const [metrics, setMetrics] = useState<CompositionMetrics>({
    fps: 0,
    avgFps: 0,
    syncDiff: 0,
    bgFrameDrops: 0,
    fgFrameDrops: 0,
    elapsed: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);

  // === Refs ===
  const bgVideoRef = useRef<HTMLVideoElement>(null); // 배경 webm 영상
  const userVideoRef = useRef<HTMLVideoElement>(null); // 사용자 카메라
  const outputCanvasRef = useRef<HTMLCanvasElement>(null); // 최종 합성 결과
  const streamRef = useRef<MediaStream | null>(null);

  // 합성 루프 상태
  const animationIdRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const startTimeRef = useRef(0);
  const fpsHistoryRef = useRef<number[]>([]);
  const last30sLogRef = useRef(0);
  const lastMetricsUpdateRef = useRef(0);
  const isProcessingFrameRef = useRef(false);
  
  // 더블 버퍼링: 이전 유효 프레임 보존 (깜빡임 방지)
  const lastValidForegroundRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // === Hooks ===
  
  // 배경 제거 Hook (기존 코드 활용)
  const {
    inputCanvasRef,  // MediaPipe 입력용
    maskCanvasRef,   // 마스크 처리용
    outputCanvasRef: bgRemovalOutputRef, // 배경 제거 결과 Canvas (hook 내부에서 생성됨)
    processFrame,
    reset: resetBgRemoval,
    isReady: isBgRemovalReady,
  } = useBackgroundRemoval();

  // === 카메라 시작 ===
  const startCamera = async () => {
    try {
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
        await userVideoRef.current.play();
      }

      console.log('[VideoComposition] 카메라 시작 완료');
    } catch (err) {
      console.error('[VideoComposition] 카메라 시작 실패:', err);
      throw new Error('카메라 접근 실패');
    }
  };

  // === 카메라 중지 ===
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }

    console.log('[VideoComposition] 카메라 중지');
  };

  // === 합성 루프 ===
  useEffect(() => {
    if (!isActive || !isBgRemovalReady) {
      console.log('[VideoComposition] 대기 중:', { isActive, isBgRemovalReady });
      return;
    }

    const bgVideo = bgVideoRef.current;
    const userVideo = userVideoRef.current;
    const outputCanvas = outputCanvasRef.current;
    const bgRemovalCanvas = bgRemovalOutputRef.current;

    if (!bgVideo || !userVideo || !outputCanvas || !bgRemovalCanvas) {
      console.warn('[VideoComposition] 필수 요소 누락:', {
        bgVideo: !!bgVideo,
        userVideo: !!userVideo,
        outputCanvas: !!outputCanvas,
        bgRemovalCanvas: !!bgRemovalCanvas,
      });
      
      // Canvas ref가 준비될 때까지 재시도
      const retryTimer = setTimeout(() => {
        // 의도적으로 재렌더링 트리거
        setMetrics(prev => ({ ...prev }));
      }, 100);
      
      return () => clearTimeout(retryTimer);
    }

    const ctx = outputCanvas.getContext('2d', {
      alpha: false,
      desynchronized: true,
    });

    if (!ctx) {
      console.error('[VideoComposition] Canvas context 초기화 실패');
      return;
    }

    // Canvas 크기 설정
    outputCanvas.width = CANVAS_WIDTH;
    outputCanvas.height = CANVAS_HEIGHT;

    // 오프스크린 Canvas 생성 (더블 버퍼링용)
    if (!offscreenCanvasRef.current) {
      const offscreen = document.createElement('canvas');
      offscreen.width = CANVAS_WIDTH;
      offscreen.height = CANVAS_HEIGHT;
      offscreenCanvasRef.current = offscreen;
    }

    // 이전 프레임 보존용 Canvas 생성
    if (!lastValidForegroundRef.current) {
      const prevFrame = document.createElement('canvas');
      prevFrame.width = FG_WIDTH;
      prevFrame.height = FG_HEIGHT;
      lastValidForegroundRef.current = prevFrame;
    }

    // 상태 초기화
    startTimeRef.current = performance.now();
    lastFrameTimeRef.current = startTimeRef.current;
    frameCountRef.current = 0;
    fpsHistoryRef.current = [];
    last30sLogRef.current = 0;

    console.log('[VideoComposition] 합성 루프 시작');

    const compositionLoop = () => {
      if (!isActive) {
        console.log('[VideoComposition] 루프 종료');
        return;
      }

      const now = performance.now();
      const delta = now - lastFrameTimeRef.current;

      // FPS 제한
      const frameInterval = 1000 / TARGET_FPS;
      if (delta < frameInterval - 1) {
        animationIdRef.current = requestAnimationFrame(compositionLoop);
        return;
      }

      // FPS 계산
      if (delta > 0) {
        const fps = Math.round(1000 / delta);
        fpsHistoryRef.current.push(fps);
        if (fpsHistoryRef.current.length > 60) fpsHistoryRef.current.shift();
        
        // FPS 표시를 throttle (500ms마다 업데이트 - 성능 개선)
        if (now - lastMetricsUpdateRef.current > 500) {
          const avgFps = fpsHistoryRef.current.length > 0
            ? Math.round(fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length)
            : 0;
          
          setMetrics(prev => ({
            ...prev,
            fps,
            avgFps,
          }));
          
          lastMetricsUpdateRef.current = now;
        }
      }

      lastFrameTimeRef.current = now;
      frameCountRef.current++;

      try {
        // 1. 배경 제거 처리 (백그라운드에서 비동기 실행)
        if (userVideo.readyState >= 2 && !isProcessingFrameRef.current) {
          isProcessingFrameRef.current = true;
          processFrame(userVideo).then(() => {
            // 새 프레임이 준비되면 이전 프레임 업데이트 (Frame Holding)
            const prevFrameCtx = lastValidForegroundRef.current?.getContext('2d');
            if (prevFrameCtx && bgRemovalCanvas && bgRemovalCanvas.width > 0) {
              // 유효한 프레임만 저장
              prevFrameCtx.clearRect(0, 0, FG_WIDTH, FG_HEIGHT);
              prevFrameCtx.drawImage(bgRemovalCanvas, 0, 0, FG_WIDTH, FG_HEIGHT);
            }
          }).finally(() => {
            isProcessingFrameRef.current = false;
          });
        }

        // 2. 합성 렌더링 (오프스크린에서 원자적으로 합성)
        if (bgVideo.readyState >= 2 && offscreenCanvasRef.current) {
          const offscreenCtx = offscreenCanvasRef.current.getContext('2d');
          if (!offscreenCtx) return;

          // 오프스크린에서 합성 (깜빡임 방지)
          offscreenCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          
          // 배경 영상 그리기
          offscreenCtx.globalCompositeOperation = 'source-over';
          offscreenCtx.drawImage(bgVideo, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

          // 전경 그리기: 이전 유효 프레임 사용 (깜빡임 제거 핵심!)
          // 새 프레임이 준비되지 않았어도 이전 프레임 표시
          if (lastValidForegroundRef.current && lastValidForegroundRef.current.width > 0) {
            offscreenCtx.globalCompositeOperation = 'source-over';
            offscreenCtx.drawImage(
              lastValidForegroundRef.current,
              CANVAS_WIDTH - FG_WIDTH - MARGIN,
              CANVAS_HEIGHT - FG_HEIGHT - MARGIN,
              FG_WIDTH,
              FG_HEIGHT
            );
          }

          // 완성된 프레임을 한 번에 메인 Canvas에 복사 (원자적 업데이트)
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          ctx.drawImage(offscreenCanvasRef.current, 0, 0);
        }
      } catch (err) {
        console.error('[VideoComposition] 렌더링 오류:', err);
      }

      // 30초마다 메트릭 보고
      const elapsed = Math.floor((now - startTimeRef.current) / 1000);
      if (elapsed > 0 && elapsed % 30 === 0 && elapsed !== last30sLogRef.current) {
        last30sLogRef.current = elapsed;

        const avgFps = fpsHistoryRef.current.length > 0
          ? Math.round(fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length)
          : 0;

        const newMetrics: CompositionMetrics = {
          fps: fpsHistoryRef.current[fpsHistoryRef.current.length - 1] || 0,
          avgFps,
          syncDiff: 0,
          bgFrameDrops: 0,
          fgFrameDrops: 0,
          elapsed,
        };

        setMetrics(newMetrics);
        console.log('[30s Composition Metrics]', newMetrics);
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
  }, [isActive, isBgRemovalReady, processFrame, bgRemovalOutputRef]);

  // === 시작 핸들러 ===
  const handleStart = async () => {
    try {
      setError(null);
      setStatus('loading-video');

      // 1. 카메라 시작
      await startCamera();

      // 2. 배경 영상 로드
      const bgVideo = bgVideoRef.current;
      if (!bgVideo) {
        throw new Error('배경 비디오 요소가 없습니다');
      }

      bgVideo.src = backgroundVideoUrl;
      bgVideo.loop = true;
      bgVideo.muted = true;

      await new Promise((resolve, reject) => {
        bgVideo.onloadeddata = resolve;
        bgVideo.onerror = reject;
      });

      console.log('[VideoComposition] 배경 영상 로드 완료');

      // 3. MediaPipe 준비 대기
      if (!isBgRemovalReady) {
        console.log('[VideoComposition] MediaPipe 초기화 대기 중...');
        // isReady가 true가 될 때까지 대기하는 로직은 useEffect에서 처리됨
      }

      // 4. 배경 영상 재생 시작
      await bgVideo.play();

      // 5. 합성 시작
      setStatus('compositing');
      setIsActive(true);

      console.log('[VideoComposition] 합성 시작 완료');

      // 6. MediaRecorder용 스트림 전달
      if (outputCanvasRef.current && onRecordingReady) {
        const stream = outputCanvasRef.current.captureStream(TARGET_FPS);
        onRecordingReady(stream);
      }

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : '알 수 없는 오류';
      setError(errorMsg);
      setStatus('error');
      console.error('[VideoComposition] 시작 실패:', err);
    }
  };

  // === 중지 핸들러 ===
  const handleStop = () => {
    setIsActive(false);
    stopCamera();
    resetBgRemoval();

    if (bgVideoRef.current) {
      bgVideoRef.current.pause();
    }

    if (animationIdRef.current) {
      cancelAnimationFrame(animationIdRef.current);
      animationIdRef.current = 0;
    }

    setStatus('stopped');
    console.log('[VideoComposition] 중지됨');
  };

  // === Cleanup ===
  useEffect(() => {
    return () => {
      handleStop();
    };
  }, []);

  return (
    <div className={`video-composition ${className}`}>
      {/* 최종 출력 Canvas (사용자에게 보이는 화면) */}
      <canvas
        ref={outputCanvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full max-w-full bg-black border-2 border-gray-700 rounded"
      />

      {/* 숨겨진 요소들 */}
      <div className="hidden">
        {/* 배경 webm 영상 */}
        <video
          ref={bgVideoRef}
          playsInline
          muted
          loop
        />
        
        {/* 사용자 카메라 */}
        <video
          ref={userVideoRef}
          playsInline
          muted
          autoPlay
        />
        
        {/* useBackgroundRemoval의 Canvas들 (DOM에 렌더링 필요) */}
        <canvas ref={bgRemovalOutputRef} />
        <canvas ref={inputCanvasRef} />
        <canvas ref={maskCanvasRef} />
      </div>

      {/* 컨트롤 UI */}
      <div className="mt-4 p-4 bg-gray-800 rounded-lg">
        <div className="flex gap-2 mb-4">
          <button
            onClick={handleStart}
            disabled={status === 'compositing'}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded transition"
          >
            시작
          </button>
          <button
            onClick={handleStop}
            disabled={status !== 'compositing'}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded transition"
          >
            중지
          </button>
        </div>

        {/* 상태 표시 */}
        <div className="text-sm space-y-1 text-gray-300">
          <div>상태: <span className="text-white">{getStatusText(status)}</span></div>
          <div>현재 FPS: <span className="text-white">{metrics.fps}</span></div>
          <div>평균 FPS (30초): <span className="text-white">{metrics.avgFps}</span></div>
          <div>배경 프레임 드롭: <span className="text-white">{metrics.bgFrameDrops}</span></div>
          <div>경과 시간: <span className="text-white">{metrics.elapsed}초</span></div>
          <div>MediaPipe: <span className="text-white">{isBgRemovalReady ? '준비됨' : '초기화 중...'}</span></div>
          <div>합성: <span className="text-white">{isActive ? '활성' : '비활성'}</span></div>
        </div>

        {/* 에러 표시 */}
        {error && (
          <div className="mt-4 p-3 bg-red-900/50 border border-red-600 rounded text-red-200">
            오류: {error}
          </div>
        )}
      </div>
    </div>
  );
};

function getStatusText(status: CompositionStatus): string {
  switch (status) {
    case 'idle': return '대기 중';
    case 'loading-video': return '영상 로드 중...';
    case 'compositing': return '합성 중';
    case 'error': return '오류 발생';
    case 'stopped': return '중지됨';
    default: return status;
  }
}