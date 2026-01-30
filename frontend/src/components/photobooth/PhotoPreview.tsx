import React, { useState } from "react";
import { RefreshCw } from "lucide-react";

interface PhotoPreviewProps {
  image: string | null;
  onRetake?: () => void;
}

export const PhotoPreview: React.FC<PhotoPreviewProps> = ({
  image,
  onRetake,
}) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="w-full aspect-video bg-white p-3 overflow-hidden flex items-center justify-center relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {image ? (
        <>
          <img
            src={image}
            alt="Captured"
            className="max-w-full max-h-full object-contain"
          />
          {onRetake && hovered && (
            <button
              onClick={onRetake}
              className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 hover:bg-opacity-60 transition-colors"
              style={{ zIndex: 2 }}
            >
              <RefreshCw size={40} className="text-white" />
            </button>
          )}
        </>
      ) : (
        <div className="flex items-center justify-center w-full h-full bg-[#ABC8FF]">
          <p className="text-center text-white font-medium">
            찍은 사진은 이곳에서!
          </p>
        </div>
      )}
    </div>
  );
};
