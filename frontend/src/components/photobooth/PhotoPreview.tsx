import React from 'react';

interface PhotoPreviewProps {
  image: string | null;
}

export const PhotoPreview: React.FC<PhotoPreviewProps> = ({ image }) => {
  return (
    <div className="w-full aspect-video bg-white p-3 overflow-hidden flex items-center justify-center">
      {image ? (
        <img src={image} alt="Captured" className="max-w-full max-h-full object-contain" />
      ) : (
        <div className="flex items-center justify-center w-full h-full bg-[#ABC8FF]">
          <p className="text-center text-white font-medium">찍은 사진은 이곳에서!</p>
        </div>
      )}
    </div>
  );
};
