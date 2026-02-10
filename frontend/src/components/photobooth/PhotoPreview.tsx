import React, { useState } from "react";
import { RefreshCw, Camera } from "lucide-react";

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
    <div className="w-full flex justify-center">
    <div
      className="w-full max-w-60 aspect-4/3 bg-slate-50 rounded-[2.5rem] overflow-hidden relative border-4 border-white shadow-inner"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {image ? (
        <>
          <img
            src={image}
            alt="Captured"
            className="w-full h-full object-cover"
          />
          {onRetake && hovered && (
            <div 
              className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] transition-all duration-300"
              style={{ zIndex: 10 }}
            >
              <button
                onClick={onRetake}
                className="flex items-center gap-2 px-6 py-3 bg-white/90 hover:bg-white text-slate-900 rounded-2xl font-bold shadow-xl transition-transform hover:scale-110 active:scale-95"
              >
                <RefreshCw size={20} className="text-sky-500" />
                다시 찍기
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center w-full h-full bg-linear-to-br from-sky-100 to-indigo-100">
          <div className="w-16 h-16 bg-white/50 rounded-3xl flex items-center justify-center mb-4 shadow-sm">
            <Camera size={32} className="text-sky-400" />
          </div>
          <p className="text-center text-sky-700/60 font-semibold tracking-tight">
            찍은 사진이 <br />
            여기에 표시됩니다
          </p>
        </div>
      )}
    </div>
    </div>
  );
};