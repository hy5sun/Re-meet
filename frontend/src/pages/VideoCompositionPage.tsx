import React, { useEffect, useRef } from 'react';
import { useBackgroundRemoval } from '@/hooks/useBackgroundRemoval';

interface Props {
  videoRef: React.RefObject<HTMLVideoElement>;
  isRunning: boolean;
}

/**
 * [주의] 이 컴포넌트는 useBackgroundRemoval 훅을 사용하여 
 * 디버그 정보(원본 캠, 텍스트) 없이 오직 '인물'만 렌더링합니다.
 */
export const BackgroundRemovalCanvas: React.FC<Props> = ({ videoRef, isRunning }) => {
  // 사용자가 보여준 useBackgroundRemoval.ts 훅을 사용합니다.
  const { outputCanvasRef, processFrame } = useBackgroundRemoval();
  const requestRef = useRef<number>();

  const animate = async () => {
    if (isRunning && videoRef.current) {
      // 프레임을 분석하여 인물 추출 (useBackgroundRemoval 내부 로직 실행)
      await processFrame(videoRef.current);
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isRunning, processFrame]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-transparent">
      {/* [핵심 수정] 
        여기에 원본 비디오를 그리던 보조 캔버스나 디버그용 div가 있었다면 싹 지웠습니다.
        오직 인물만 추출된 결과물(outputCanvasRef)만 화면에 보여줍니다. 
      */}
      <canvas
        ref={outputCanvasRef}
        className="w-full h-full object-contain"
        style={{ 
          // 훅에서 이미 인물 외 영역을 clearRect로 지웠으므로 
          // 아래에 깔린 CSS 배경색이 그대로 투과되어 보입니다.
          backgroundColor: 'transparent' 
        }}
      />
    </div>
  );
};