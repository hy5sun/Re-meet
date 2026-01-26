import React, { useRef, useEffect } from 'react';
import { Rnd } from 'react-rnd';
import { useBackgroundRemoval } from '@/hooks/useBackgroundRemoval';

interface BackgroundRemovalCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isRunning: boolean;
  onStatsUpdate?: (stats: { fps: number; drops: number }) => void;
}

export function BackgroundRemovalCanvas({
  videoRef,
  isRunning,
  onStatsUpdate,
}: BackgroundRemovalCanvasProps) {
  const animationIdRef = useRef<number | null>(null);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  const {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef,
    processFrame,
    reset,
    isReady,
  } = useBackgroundRemoval();

  // ===== requestAnimationFrame 루프 (핵심!) =====
  useEffect(() => {
    console.log(`[Component] useEffect: isRunning=${isRunning}, isReady=${isReady}`);
    
    if (!isRunning || !isReady) {
      console.log('[Component] 루프 시작 조건 미충족');
      return;
    }

    console.log('[Component] rAF 루프 시작');

    const loop = async () => {
      if (!videoRef.current || !isRunning) {
        console.log('[Component] 루프 중단');
        return;
      }

      // 비디오가 준비되었는지 확인
      if (videoRef.current.readyState < 2) {
        animationIdRef.current = requestAnimationFrame(loop);
        return;
      }

      // 프레임 처리
      await processFrame(videoRef.current);

      // FPS 계산
      frameCountRef.current++;
      const now = performance.now();
      if (now - lastTimeRef.current >= 1000) {
        const fps = Math.round((frameCountRef.current * 1000) / (now - lastTimeRef.current));
        onStatsUpdate?.({ fps, drops: 0 });
        console.log(`[Component] FPS: ${fps}`);
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }

      animationIdRef.current = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      console.log('[Component] rAF cleanup');
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [isRunning, isReady, videoRef, processFrame, onStatsUpdate]);

  // 리셋
  useEffect(() => {
    if (!isRunning) {
      reset();
      frameCountRef.current = 0;
      lastTimeRef.current = performance.now();
    }
  }, [isRunning, reset]);

  return (
    <>
      {/* Hidden canvases */}
      <canvas ref={inputCanvasRef} style={{ display: 'none' }} />
      <canvas ref={maskCanvasRef} style={{ display: 'none' }} />

      {/* Debug: 원본 비디오 표시 (테스트용) */}
      {videoRef.current && (
        <div style={{ marginBottom: 10 }}>
          <p style={{ color: '#fff' }}>원본 비디오 (디버그)</p>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: 320, border: '1px solid red' }}
          />
        </div>
      )}

      {/* Output canvas */}
      <Rnd
        default={{ x: 100, y: 100, width: 640, height: 360 }}
        minWidth={320}
        minHeight={180}
        lockAspectRatio={16 / 9}
      >
        <canvas
          ref={outputCanvasRef}
          style={{
            width: '100%',
            height: '100%',
            border: '2px solid #4CAF50',
            transform: 'scaleX(-1)',
            backgroundColor: '#222', // 검은색 대신 회색 (디버그용)
          }}
        />
      </Rnd>

      {/* Debug info */}
      <div style={{ color: '#fff', marginTop: 10 }}>
        <p>isReady: {isReady ? 'YES' : 'NO'}</p>
        <p>isRunning: {isRunning ? 'YES' : 'NO'}</p>
        <p>Video readyState: {videoRef.current?.readyState ?? 'N/A'}</p>
      </div>
    </>
  );
}