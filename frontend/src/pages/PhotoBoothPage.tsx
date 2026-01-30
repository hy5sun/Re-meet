import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CompositionCanvas } from "@/components/photobooth/CompositionCanvas";
import { LayerManager } from "@/components/photobooth/LayerManager";
import { PhotoPreview } from "@/components/photobooth/PhotoPreview";
import { PosePreview } from "@/components/photobooth/PosePreview";
import { usePhotoCapture } from "@/hooks/usePhotoCapture";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";

export const PhotoBoothPage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isBgRemovalReady, setIsBgRemovalReady] = useState(false);
  const [resetLayerFn, setResetLayerFn] = useState<
    ((layerId: string) => void) | null
  >(null);

  const { capturedMedia, countdown, videoUrls, removeCapturedMedia } =
    usePhotoBoothStore();
  const photoCapture = usePhotoCapture(canvasRef);
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCanvasReady = (canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
    setIsCanvasReady(true);
  };

  const handleBgRemovalReady = (ready: boolean) => {
    setIsBgRemovalReady(ready);
  };

  const handleResetLayerReady = (resetFn: (layerId: string) => void) => {
    setResetLayerFn(() => resetFn);
  };

  // 공통 촬영 함수 (에러/로딩 안내 포함)
  const captureWithCountdown = () => {
    if (countdown.isActive) return;
    if (!isCanvasReady) {
      setErrorMsg("캔버스가 준비되지 않았습니다.");
      return;
    }
    if (!isBgRemovalReady) {
      setErrorMsg("배경 제거 준비가 완료되지 않았습니다.");
      return;
    }
    setErrorMsg(null);
    photoCapture.capturePhotoWithCountdown();
  };

  // 다시 찍기: 마지막 사진 삭제 후 재촬영
  const handleRetake = () => {
    if (latestPhoto?.id) {
      removeCapturedMedia(latestPhoto.id);
    }
    captureWithCountdown();
  };

  // 사진 촬영
  const handleCapture = captureWithCountdown;

  // 다음으로 넘어가기
  const handleGoToDecorate = () => {
    if (latestPhotoUrl) {
      navigate("/decorate", { state: { imageUrl: latestPhotoUrl } });
    }
  };

  // 가장 최근에 촬영한 사진의 썸네일 URL 가져오기
  const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];
  const latestPhotoUrl = latestPhoto?.thumbnailUrl || null;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col p-4 lg:p-6 overflow-x-hidden">
      <main className="flex-1 max-w-350 mx-auto w-full grid grid-cols-[1fr_350px] gap-12 items-center">
        {/* Left: Main content */}
        <div className="flex flex-col items-center justify-center max-w-4xl mx-auto w-full">
          {/* Layer Manager - centered and narrower than canvas */}
          <div className="flex relative z-10 w-full">
            <div className="mx-5 flex-1 min-w-0">
              <LayerManager
                onResetLayer={(layerId) => resetLayerFn?.(layerId)}
              />
            </div>
          </div>
          {/* Canvas with white border effect */}
          <div className="flex justify-center relative z-20 w-full">
            <div className="bg-white p-4 rounded-2xl shadow-[0_-4px_12px_rgba(0,0,0,0.15)] w-full">
              <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                <CompositionCanvas
                  onCanvasReady={handleCanvasReady}
                  onBgRemovalReady={handleBgRemovalReady}
                  onResetLayerReady={handleResetLayerReady}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sidebar */}
        <aside className="flex flex-col gap-6 justify-center items-center">
          <PhotoPreview
            image={latestPhotoUrl}
            onRetake={latestPhotoUrl ? handleRetake : undefined}
          />
          <PosePreview videoUrl={videoUrls.poseVideoUrl} />
          {errorMsg && (
            <div className="w-full text-center text-red-400 text-sm mb-2">
              {errorMsg}
            </div>
          )}
          {latestPhotoUrl ? (
            <button
              onClick={handleGoToDecorate}
              className="w-full py-4 text-lg font-bold text-white rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-green-600 hover:bg-green-700"
            >
              사진 꾸미러 가기
            </button>
          ) : (
            <button
              onClick={handleCapture}
              disabled={countdown.isActive}
              className="w-full py-4 text-lg font-bold text-white rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: "#2974FF" }}
            >
              {countdown.isActive
                ? `촬영 중... ${countdown.isActive}`
                : "사진 찍기 시작"}
            </button>
          )}
        </aside>
      </main>
    </div>
  );
};
