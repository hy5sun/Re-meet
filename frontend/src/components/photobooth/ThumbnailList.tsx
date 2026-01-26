/**
 * ThumbnailList Component
 * 촬영된 사진/영상 썸네일 목록
 */

import React from 'react';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';
import type { CapturedMedia } from '@/types/photobooth';

interface ThumbnailListProps {
  onDownload: (media: CapturedMedia) => void;
  className?: string;
}

export const ThumbnailList: React.FC<ThumbnailListProps> = ({ onDownload, className = '' }) => {
  const { capturedMedia, removeCapturedMedia, selectedMediaId, selectMedia } =
    usePhotoBoothStore();

  if (capturedMedia.length === 0) {
    return (
      <div className={`flex items-center justify-center h-full ${className}`}>
        <p className="text-gray-400 text-sm">촬영된 항목이 없습니다</p>
      </div>
    );
  }

  return (
    <div className={`space-y-3 overflow-y-auto ${className}`}>
      {capturedMedia.map((media) => (
        <div
          key={media.id}
          className={`
            relative group rounded-lg overflow-hidden border-2 transition-all
            ${
              selectedMediaId === media.id
                ? 'border-blue-500 shadow-lg shadow-blue-500/50'
                : 'border-gray-700 hover:border-gray-500'
            }
          `}
          onClick={() => selectMedia(media.id === selectedMediaId ? null : media.id)}
        >
          {/* 썸네일 */}
          <div className="relative aspect-video bg-gray-800">
            {media.type === 'photo' ? (
              <img
                src={media.thumbnailUrl}
                alt="촬영된 사진"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="relative w-full h-full">
                <video
                  src={media.downloadUrl}
                  className="w-full h-full object-cover"
                  muted
                  loop
                  onMouseEnter={(e) => e.currentTarget.play()}
                  onMouseLeave={(e) => {
                    e.currentTarget.pause();
                    e.currentTarget.currentTime = 0;
                  }}
                />
                {/* 재생 아이콘 */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-12 h-12 bg-black/50 rounded-full flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {/* Hover 액션 버튼 */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              {/* 다운로드 */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDownload(media);
                }}
                className="p-2 bg-blue-500 hover:bg-blue-600 rounded-full transition-colors"
                title="다운로드"
              >
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>

              {/* 삭제 */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('이 항목을 삭제하시겠습니까?')) {
                    removeCapturedMedia(media.id);
                  }
                }}
                className="p-2 bg-red-500 hover:bg-red-600 rounded-full transition-colors"
                title="삭제"
              >
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* 메타 정보 */}
          <div className="p-2 bg-gray-900">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">
                {media.type === 'photo' ? '사진' : `영상 ${media.duration?.toFixed(1)}s`}
              </span>
              <span className="text-gray-500">
                {new Date(media.timestamp).toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
