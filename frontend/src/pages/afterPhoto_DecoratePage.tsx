// src/pages/afterPhoto_DecoratePage.tsx
import React, { useCallback, useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { Upload, Trash2, Check, Loader2 } from "lucide-react";
import { usePhotoEditor } from "@/hooks/usePhotoEditor";
import { PhotoEditorCanvas } from "@/components/photoEditor/PhotoEditorCanvas";
import { FilterPanel } from "@/components/photoEditor/FilterPanel";
import { StickerPanel } from "@/components/photoEditor/StickerPanel";
import { DrawingToolbar } from "@/components/photoEditor/DrawingToolbar";
import { uploadFinalImage } from "@/api/roomService";

export const PhotoDecoratePage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // ✅ 추가: Auth & Room (페이지 동기화를 위해 필요)
  const { user } = useAuthStore();
  const { roomInfo, myUserId: storeMyUserId } = useRoomStore();
  
  // 공통 store에서 상태 가져오기
  const { roomCode, currentStage, nextStage } = useSessionStore(); // ✅ 추가: currentStage, nextStage
  const { enhancedImageUrl, latestCutUrl } = usePhotoBoothStore();
  
  // ✅ 추가: WebRTC (페이지 동기화를 위해 필요)
  const {
    myUserId: webrtcMyUserId,
    signalingService,
    sendToAll,
  } = useWebRTCStore();
  
  // ✅ 추가: myUserId 우선순위
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;
  
  // ✅ 추가: 방장 여부 확인
  const isHost = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    return roomInfo.hostId === myUserId;
  }, [roomInfo, myUserId]);
  
  // imageUrl 우선순위: location.state > enhancedImageUrl > latestCutUrl
  const imageUrl = location.state?.imageUrl || enhancedImageUrl || latestCutUrl || null;
  const [showNoImageMsg, setShowNoImageMsg] = useState(false);
  const [imgError] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);


  // --- [NEW] Robust stage-change & navigation logic ---
  // Host: send stage-change only on explicit action (handleGoToResult)
  const handleGoToResult = () => {
    if (!isHost) {
      alert("방장만 다음 단계로 진행할 수 있습니다.");
      return;
    }
    // Only send if not already at result
    if (currentStage !== "result") {
      sendToAll("stage-change", { stage: "result" });
      nextStage();
    }
  };

  // Participant: listen for stage-change and update state only
  React.useEffect(() => {
    if (!signalingService?.socket) return;
    const handleStageChange = (data: any) => {
      const payload = data?.payload ?? data;
      if (payload?.stage && payload.stage !== currentStage) {
        useSessionStore.getState().setStage(payload.stage);
      }
    };
    signalingService.socket.on("stage-change", handleStageChange);
    return () => {
      signalingService.socket?.off("stage-change", handleStageChange);
    };
  }, [signalingService, currentStage]);

  // All: navigate based on currentStage changes (single source of truth)
  React.useEffect(() => {
    const stageToRoute: Record<string, string> = {
      "result": "/after-photo/download",
    };
    const route = stageToRoute[currentStage];
    if (route && window.location.pathname !== route) {
      navigate(route);
    }
  }, [currentStage, navigate]);

  // imageUrl 또는 roomCode가 없으면 안내 메시지 표시 후 2초 뒤 홈으로 이동
  React.useEffect(() => {
    if (!imageUrl || !roomCode) {
      setShowNoImageMsg(true);
      const timer = setTimeout(() => {
        navigate("/", { replace: true });
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [imageUrl, roomCode, navigate]);

  const {
    canvas,
    initCanvas,
    backgroundImage,
    isDrawingMode,
    drawingOptions,
    toggleDrawingMode,
    updateDrawingOptions,
    applyFilterToImage,
    currentFilter,
    exportImage,
    clearObjects,
    undo,
  } = usePhotoEditor(imageUrl);

  const handleCanvasReady = useCallback(
    (canvas: HTMLCanvasElement) => {
      initCanvas(canvas);
    },
    [initCanvas],
  );

  const handleUpload = async () => {
    if (!roomCode || isUploading) return;

    const dataUrl = exportImage();
    if (!dataUrl) return;

    setIsUploading(true);
    try {
      // dataURL → File 변환
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `decorated-${Date.now()}.png`, { type: "image/png" });

      await uploadFinalImage(roomCode, file);
      setIsUploaded(true);
    } catch (error) {
      console.error("최종 이미지 업로드 실패:", error);
      alert("이미지 업로드에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    if (window.confirm("모든 편집 내용을 삭제하시겠습니까?")) {
      clearObjects();
    }
  };



  if (showNoImageMsg) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="bg-gray-800 text-white rounded-xl p-8 text-2xl font-bold shadow-lg">
          사진이 없습니다. 홈으로 이동합니다...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6 flex items-center justify-center">
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 왼쪽: 사진 미리보기 */}
        <div className="bg-gray-800 rounded-xl p-6 flex items-center justify-center">
          {/* 이미지 로딩 실패 안내 */}
          {imgError ? (
            <div className="text-red-400 text-lg">
              이미지 로딩에 실패했습니다.
            </div>
          ) : (
            <PhotoEditorCanvas onCanvasReady={handleCanvasReady} />
          )}
        </div>

        {/* 오른쪽: 편집 도구 */}
        <div className="flex flex-col gap-6">
          {/* 헤더 */}
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-white">사진 꾸미기</h1>
            <div className="flex gap-3">
              <button
                onClick={handleClear}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 size={20} />
                초기화
              </button>
              <button
                onClick={handleUpload}
                disabled={isUploading || isUploaded}
                className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors ${
                  isUploaded
                    ? "bg-green-600"
                    : isUploading
                    ? "bg-blue-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isUploaded ? (
                  <><Check size={20} /> 업로드 완료</>
                ) : isUploading ? (
                  <><Loader2 size={20} className="animate-spin" /> 업로드 중...</>
                ) : (
                  <><Upload size={20} /> 저장하기</>
                )}
              </button>
              {/* ✅ 추가: 방장 전용 다음 단계로 버튼 */}
              {isHost && (
                <button
                  onClick={handleGoToResult}
                  className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-bold"
                >
                  다음 단계로
                </button>
              )}
            </div>
          </div>

          {/* 편집 도구 컨텐츠 */}
          <div className="flex flex-col gap-4">
            {/* 상단: 필터 */}
            <div className="rounded-lg bg-gray-700 p-4 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-white">필터</h3>
              {backgroundImage ? (
                <FilterPanel
                  canvas={canvas}
                  backgroundImage={backgroundImage}
                  applyFilterToImage={applyFilterToImage}
                  currentFilter={currentFilter}
                />
              ) : (
                <div className="text-center text-gray-400">
                  이미지를 불러오는 중입니다...
                </div>
              )}
            </div>

            {/* 하단: 스티커 & 그림 그리기 */}
            <div className="grid grid-cols-2 gap-4 ">
              <div>
                <StickerPanel canvas={canvas} />
              </div>
              <div>
                <DrawingToolbar
                  isDrawingMode={isDrawingMode}
                  onToggleDrawing={toggleDrawingMode}
                  drawingOptions={drawingOptions}
                  onDrawingOptionsChange={updateDrawingOptions}
                  onUndo={undo}
                />
              </div>
            </div>
          </div>

          {/* 도움말 */}
          <div className="mt-auto bg-gray-800 rounded-lg p-4">
            <p className="text-gray-400 text-sm">
              💡 팁: 스티커를 클릭하여 선택하고 드래그하여 이동, 모서리를
              드래그하여 크기 조절 및 회전할 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};