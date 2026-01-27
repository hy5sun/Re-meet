import React, { useRef, useState } from 'react';
import { CompositionCanvas } from '@/components/photobooth/CompositionCanvas';
import { LayerManager } from '@/components/photobooth/LayerManager';
import { PhotoPreview } from '@/components/photobooth/PhotoPreview';
import { PosePreview } from '@/components/photobooth/PosePreview';
import { usePhotoCapture } from '@/hooks/usePhotoCapture';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';

export const PhotoBoothPage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isBgRemovalReady, setIsBgRemovalReady] = useState(false);

  const { capturedMedia, countdown } = usePhotoBoothStore();
  const photoCapture = usePhotoCapture(canvasRef);

  const handleCanvasReady = (canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setIsCanvasReady(true);
  };

  const handleBgRemovalReady = (ready: boolean) => {
    setIsBgRemovalReady(ready);
  };

  const handleCapture = () => {
    if (countdown.isActive || !isCanvasReady || !isBgRemovalReady) {
      return;
    }
    photoCapture.capturePhotoWithCountdown();
  };

  // 가장 최근에 촬영한 사진의 썸네일 URL 가져오기
  const latestPhoto = capturedMedia.filter(m => m.type === 'photo')[0];
  const latestPhotoUrl = latestPhoto?.thumbnailUrl || null;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col p-4 lg:p-6">
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* Left: Main content */}
        <div className="flex flex-col gap-4">
          <LayerManager />
          <div className="relative flex-1 aspect-video bg-black rounded-lg overflow-hidden shadow-2xl">
            <CompositionCanvas
              backgroundVideoUrl="/final_video.webm"
              onCanvasReady={handleCanvasReady}
              onBgRemovalReady={handleBgRemovalReady}
            />
          </div>
        </div>

        {/* Right: Sidebar */}
        <aside className="flex flex-col gap-6">
          <PhotoPreview image={latestPhotoUrl} />
          <PosePreview videoUrl="/final_video.webm" />
          <button
            onClick={handleCapture}
            disabled={!isCanvasReady || !isBgRemovalReady || countdown.isActive}
            className="w-full py-4 text-lg font-bold text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#2974FF' }}
          >
            {countdown.isActive ? `촬영 중... ${countdown.isActive}` : '사진 찍기 시작'}
          </button>
        </aside>
      </main>
    </div>
  );
};
