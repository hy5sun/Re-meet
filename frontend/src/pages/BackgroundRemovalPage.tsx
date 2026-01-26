import React, { useRef, useState } from 'react';
import { BackgroundRemovalCanvas } from '@/components/media/BackgroundRemovalCanvas';

export default function BackgroundRemovalPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [stats, setStats] = useState({ fps: 0, drops: 0 });

  const startCamera = async () => {
    try {
      console.log('[Page] 카메라 시작 시도...');
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      console.log('[Page] 카메라 stream 획득 성공');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        console.log('[Page] 비디오 재생 시작');
        setIsRunning(true);
      } else {
        console.error('[Page] videoRef.current is null');
      }
    } catch (err) {
      console.error('[Page] 카메라 접근 실패:', err);
      alert(`카메라 접근 실패: ${err}`);
    }
  };

  const stopCamera = () => {
    console.log('[Page] 카메라 중지');
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsRunning(false);
  };

  return (
    <div style={{ padding: 20, background: '#1a1a1a', minHeight: '100vh' }}>
      <h1 style={{ color: '#fff' }}>배경 제거 테스트</h1>

      <div style={{ marginBottom: 20 }}>
        <button 
          onClick={startCamera} 
          disabled={isRunning}
          style={{ padding: '10px 20px', marginRight: 10, color: 'white' }}
        >
          시작
        </button>
        <button 
          onClick={stopCamera} 
          disabled={!isRunning}
          style={{ padding: '10px 20px', color: 'white' }}
        >
          중지
        </button>
        <span style={{ color: '#fff', marginLeft: 20 }}>
          FPS: {stats.fps} | Running: {isRunning ? 'YES' : 'NO'}
        </span>
      </div>

      {/* Hidden video */}
      <video 
        ref={videoRef} 
        style={{ display: 'none' }} 
        autoPlay 
        playsInline 
        muted 
      />

      {/* Canvas Component */}
      <BackgroundRemovalCanvas
        videoRef={videoRef}
        isRunning={isRunning}
        onStatsUpdate={setStats}
      />
    </div>
  );
}