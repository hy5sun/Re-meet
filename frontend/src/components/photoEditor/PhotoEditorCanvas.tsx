import { useEffect, useRef } from "react";

interface PhotoEditorCanvasProps {
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

export const PhotoEditorCanvas = ({
  onCanvasReady,
}: PhotoEditorCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      onCanvasReady(canvasRef.current);
    }
  }, [onCanvasReady]);

  return (
    <div className="flex items-center justify-center w-full h-full rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        id="photo-editor-canvas"
        style={{ display: "block", maxWidth: "100%", height: "100%", objectFit: "contain" }}
      />
    </div>
  );
};
