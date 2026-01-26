/**
 * CaptureButton Component
 * 촬영 시작/중지 버튼 (카운트다운은 Canvas에 표시됨)
 */

import React from 'react';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';

interface CaptureButtonProps {
  onCapture: () => void;
  disabled?: boolean;
}

export const CaptureButton: React.FC<CaptureButtonProps> = ({ onCapture, disabled = false }) => {
  const { countdown, isRecording } = usePhotoBoothStore();

  const handleClick = () => {
    console.log('[CaptureButton] Button clicked', { disabled, countdownActive: countdown.isActive });
    if (disabled || countdown.isActive) {
      console.log('[CaptureButton] Click ignored');
      return;
    }
    console.log('[CaptureButton] Calling onCapture');
    onCapture();
  };

  return (
    <div className="relative flex flex-col items-center gap-2">
      {/* 촬영 버튼 */}
      <button
        onClick={handleClick}
        disabled={disabled}
        className={`
          relative w-20 h-20 rounded-full border-4 
          transition-all duration-200
          ${
            isRecording
              ? 'border-red-500 bg-red-500'
              : disabled
              ? 'border-gray-400 bg-gray-600 cursor-not-allowed'
              : countdown.isActive
              ? 'border-blue-400 bg-blue-500 scale-95'
              : 'border-white bg-white/20 hover:bg-white/40 active:scale-95'
          }
        `}
      >
        {/* 녹화 중 표시 */}
        {isRecording && (
          <div className="absolute inset-2 bg-white rounded-sm animate-pulse"></div>
        )}

        {/* 일반 상태 */}
        {!isRecording && !countdown.isActive && (
          <div className="absolute inset-2 bg-white rounded-full"></div>
        )}
      </button>

      {/* 녹화 중 텍스트 */}
      {isRecording && (
        <p className="text-center text-sm text-red-400 font-semibold">녹화 중...</p>
      )}

      {/* 카운트다운 진행 중 */}
      {countdown.isActive && (
        <p className="text-center text-sm text-blue-400 font-semibold">카운트다운 중...</p>
      )}
    </div>
  );
};
