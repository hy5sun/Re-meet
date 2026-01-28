import React, { useRef, useState } from 'react';

interface PosePreviewProps {
  videoUrl: string;
}

export const PosePreview: React.FC<PosePreviewProps> = ({ videoUrl }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const togglePlayPause = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="w-full relative max-w-60">
      <div className="relative group w-full aspect-3/4 rounded-lg overflow-hidden">
        <h3
          className="absolute top-0 left-0 z-10 bg-white text-black text-lg font-semibold py-1 px-2 rounded-br-lg shadow-lg">
          포즈 영상
        </h3>
        <video
          ref={videoRef}
          src={videoUrl}
          autoPlay
          loop
          muted
          className="w-full h-full object-cover"
        />
        <button
          onClick={togglePlayPause}
          className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          {isPlaying ? (
            <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
            </svg>
          ) : (
            <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};
