/**
 * PhotoBoothPage
 * 실시간 촬영 화면 메인 페이지
 * 
 * 구성:
 * - 중앙: 실시간 합성 영상 (CompositionCanvas)
 * - 오른쪽: 촬영된 사진/영상 목록 (ThumbnailList)
 * - 하단: 촬영 버튼 (CaptureButton)
 * 
 * 기능:
 * - 3초 카운트다운 후 촬영
 * - 사진/영상 캡처
 * - 다운로드
 * - 반응형 레이아웃
 */

import React, { useRef, useState } from 'react';
import { CompositionCanvas } from '@/components/photobooth/CompositionCanvas';
import { CaptureButton } from '@/components/photobooth/CaptureButton';
import { ThumbnailList } from '@/components/photobooth/ThumbnailList';
import { usePhotoCapture } from '@/hooks/usePhotoCapture';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';

export const PhotoBoothPage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);

  const { mode, setMode, isRecording, capturedMedia, countdown } = usePhotoBoothStore();
  const photoCapture = usePhotoCapture(canvasRef);
  
  console.log('[PhotoBoothPage] photoCapture:', photoCapture);

  const handleCanvasReady = (canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setIsCanvasReady(true);
    console.log('[PhotoBoothPage] Canvas 준비 완료');
  };

  const handleCapture = () => {
    console.log('[PhotoBoothPage] handleCapture called', { 
      mode, 
      isRecording, 
      countdownActive: countdown.isActive,
      canvasReady: isCanvasReady 
    });

    // 카운트다운 진행 중이면 무시
    if (countdown.isActive) {
      console.log('[PhotoBoothPage] 카운트다운 진행 중');
      return;
    }

    // 영상 모드 + 녹화 중 → 중지
    if (mode === 'video' && isRecording) {
      console.log('[PhotoBoothPage] 녹화 중지');
      photoCapture.stopRecording();
      return;
    }

    // 촬영 시작
    console.log('[PhotoBoothPage] 촬영 시작:', mode);
    console.log('[PhotoBoothPage] capturePhotoWithCountdown:', photoCapture.capturePhotoWithCountdown);
    console.log('[PhotoBoothPage] startVideoWithCountdown:', photoCapture.startVideoWithCountdown);
    
    if (mode === 'photo') {
      const typeCheck = typeof photoCapture.capturePhotoWithCountdown;
      console.log('[PhotoBoothPage] typeof check:', typeCheck);
      if (typeCheck === 'function') {
        console.log('[PhotoBoothPage] 함수 호출 직전!');
        photoCapture.capturePhotoWithCountdown();
        console.log('[PhotoBoothPage] 함수 호출 완료!');
      } else {
        console.error('[PhotoBoothPage] capturePhotoWithCountdown is not a function!', typeCheck);
      }
    } else {
      if (typeof photoCapture.startVideoWithCountdown === 'function') {
        photoCapture.startVideoWithCountdown();
      } else {
        console.error('[PhotoBoothPage] startVideoWithCountdown is not a function!');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* 헤더 */}
      <header className="border-b border-gray-700 bg-gray-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">📸 AI 동반자 포토부스</h1>

            {/* 모드 전환 */}
            <div className="flex gap-2 p-1 bg-gray-800 rounded-lg">
              <button
                onClick={() => setMode('photo')}
                disabled={isRecording}
                className={`
                  px-4 py-2 rounded-md font-medium transition-all
                  ${
                    mode === 'photo'
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-400 hover:text-white'
                  }
                  ${isRecording ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                📷 사진
              </button>
              <button
                onClick={() => setMode('video')}
                disabled={isRecording}
                className={`
                  px-4 py-2 rounded-md font-medium transition-all
                  ${
                    mode === 'video'
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-400 hover:text-white'
                  }
                  ${isRecording ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                🎥 영상
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          {/* 왼쪽: 촬영 화면 */}
          <div className="space-y-4">
            {/* 합성 Canvas */}
            <div className="relative aspect-video bg-gray-800 rounded-lg overflow-hidden shadow-2xl">
              <CompositionCanvas
                backgroundVideoUrl="/final_video.webm"
                onCanvasReady={handleCanvasReady}
              />
            </div>

            {/* 촬영 버튼 */}
            <div className="flex justify-center">
              <CaptureButton onCapture={handleCapture} disabled={!isCanvasReady} />
            </div>

            {/* 안내 메시지 */}
            <div className="text-center text-sm text-gray-400">
              {!isCanvasReady ? (
                <p>🔄 카메라 준비 중...</p>
              ) : countdown.isActive ? (
                <p className="text-blue-400">⏱️ 카운트다운 진행 중...</p>
              ) : mode === 'photo' ? (
                <p>📸 촬영 버튼 클릭 → 3초 카운트다운 → 사진 + 촬영 순간 영상 저장</p>
              ) : isRecording ? (
                <p className="text-red-400">🔴 녹화 중입니다. 버튼을 다시 클릭하면 중지됩니다</p>
              ) : (
                <p>🎥 촬영 버튼 클릭 → 3초 카운트다운 → 녹화 시작 (중지 버튼으로 종료)</p>
              )}
            </div>
          </div>

          {/* 오른쪽: 썸네일 리스트 */}
          <div className="bg-gray-800 rounded-lg p-4 lg:max-h-[calc(100vh-12rem)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                촬영 목록 <span className="text-sm text-gray-400">({capturedMedia.length})</span>
              </h2>

              {/* 전체 삭제 */}
              {capturedMedia.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm('모든 항목을 삭제하시겠습니까?')) {
                      usePhotoBoothStore.getState().clearAllMedia();
                    }
                  }}
                  className="text-xs text-red-400 hover:text-red-300 transition-colors"
                >
                  전체 삭제
                </button>
              )}
            </div>

            <ThumbnailList
              onDownload={photoCapture.downloadMedia}
              className="flex-1"
            />
          </div>
        </div>
      </main>

      {/* 푸터 */}
      <footer className="mt-12 py-6 border-t border-gray-800 text-center text-sm text-gray-500">
        <p>💡 팁: 촬영된 사진/영상은 썸네일 위에 마우스를 올려 다운로드할 수 있습니다</p>
      </footer>
    </div>
  );
};
