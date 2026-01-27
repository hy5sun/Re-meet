import type { ImgHTMLAttributes } from "react";

interface ImageDisplayProps extends ImgHTMLAttributes<HTMLImageElement> {
  ratio?: "square" | "video" | "auto";
}

const ImageDisplay = ({ ratio = "square", className, ...props }: ImageDisplayProps) => {
  const aspectStyles = {
    square: "aspect-square",
    video: "aspect-video",
    auto: "aspect-auto",
  };

  return (
    <div className={`overflow-hidden rounded-2xl bg-zinc-800 ${aspectStyles[ratio]} ${className}`}>
      <img
        {...props}
        className="h-full w-full object-cover transition-transform hover:scale-105"
      />
    </div>
  );
};

export default ImageDisplay;