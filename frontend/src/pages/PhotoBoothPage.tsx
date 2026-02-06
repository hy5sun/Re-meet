// src/pages/PhotoBoothPage.tsx
import React, { useRef, useState, useEffect, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useNavigate } from "react-router-dom";
import CompositionCanvas from "@/components/photobooth/CompositionCanvas";
import { LayerManager } from "@/components/photobooth/LayerManager";
import { PhotoPreview } from "@/components/photobooth/PhotoPreview";
import { PosePreview } from "@/components/photobooth/PosePreview";
import { usePhotoCapture } from "@/hooks/usePhotoCapture";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
import { uploadCutOriginal, uploadCutEnhanced, getRoomCuts } from "@/api/roomService";
import { getAvatarVideo } from "@/api/avatarService";

export const PhotoBoothPage: React.FC = () => {
  // Auth
  const { user, isAuthenticated } = useAuthStore();
  
  // Room
  const {
    myUserId: storeMyUserId,
    setMyUserId,
    setMyNickname,
    roomInfo,
  } = useRoomStore();

  // Session
  const { roomCode, nextStage } = useSessionStore();

  // Layer
  const { peers, sendToAll, signalingService } = useWebRTCStore();
  
  // compositionConfig, setLayers 등 한 번에 구조분해
  const { 
    setLayers, 
    compositionConfig, 
    capturedMedia, 
    countdown, 
    videoUrls, 
    isCapturing,
    isCutProcessing,
    enhancedImageUrl,
    removeCapturedMedia,
    clearEnhancedImage,
    setVideoUrls,
  } = usePhotoBoothStore();

  // myUserId 우선순위 (WebRTCStore, RoomStore, Auth)
  const {
    myUserId: webrtcMyUserId,
    isConnected,
    joinRoom,
  } = useWebRTCStore();
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  // 방장 여부 확인
  const isHost = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    return roomInfo.hostId === myUserId;
  }, [roomInfo, myUserId]);

  // ✅ peers/layers 동기화: peers의 position, width, height 등 실시간 반영
  useEffect(() => {
    if (!myUserId) return;

    const aiLayer = {
      id: 'ai-companion',
      name: 'AI 동반자',
      type: 'background' as const,
      zIndex: 0,
    };

    // 내 레이어 (peers에서 내 정보 제외)
    const myLayer = {
      id: myUserId,
      name: user?.nickname || '나',
      type: 'user' as const,
      zIndex: 1,
      x: peers[myUserId]?.position?.x ?? 0,
      y: peers[myUserId]?.position?.y ?? 0,
      width: peers[myUserId]?.width ?? compositionConfig.userWidth,
      height: peers[myUserId]?.height ?? compositionConfig.userHeight,
    };

    // peers에서 본인 제외, 각 peer의 position/width/height 실시간 반영
    // id가 없는 peer는 필터링 (draggableId 오류 방지)
    const peerLayers = Object.values(peers)
      .filter((peer) => peer.id && peer.id !== myUserId)
      .map((peer, index) => ({
        id: peer.id,
        name: peer.nickname || `참가자 ${index + 1}`,
        type: 'user' as const,
        zIndex: 2 + index,
        x: peer.position?.x ?? 0,
        y: peer.position?.y ?? 0,
        width: typeof peer.width === 'number' ? peer.width : compositionConfig.userWidth,
        height: typeof peer.height === 'number' ? peer.height : compositionConfig.userHeight,
      }));

    setLayers([aiLayer, myLayer, ...peerLayers]);
  }, [peers, myUserId, user, compositionConfig, setLayers]);


  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!myUserId || !user || !user.nickname) return;
    if (!isConnected) {
      // roomCode is not available, so skip joinRoom
    }
  }, [myUserId, user, isConnected, joinRoom]);

  // 초기화: 내 정보 store에 반영
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);
  
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isBgRemovalReady, setIsBgRemovalReady] = useState(false);
  const [resetLayerFn, setResetLayerFn] = useState<
    ((layerId: string) => void) | null
  >(null);

  const photoCapture = usePhotoCapture(canvasRef);
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // ✅ 촬영 후 업로드 상태 관리
  const [isUploading, setIsUploading] = useState(false);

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

  // AI 영상 URL 가져오기 (idle/action)
  // 명세/구현 필드명 모두 대응 (avatarVideoId | videoId)
  useEffect(() => {
    if (!isHost) return;
    const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId;
    if (!avatarVideoId) return;

    let cancelled = false;

    const fetchVideo = async () => {
      try {
        const data = await getAvatarVideo(avatarVideoId);
        if (cancelled) return;

        if (data.status !== "COMPLETED") {
          setErrorMsg("AI 영상이 아직 준비되지 않았습니다.");
          return;
        }

        const nextVideoUrls = {
          idleVideoUrl: data.idlePoseUrl || "/pre_video.webm",
          poseVideoUrl: data.actionPoseUrl || "/pose_video.webm",
        };

        setVideoUrls(nextVideoUrls);
        // 참가자들에게 AI 영상 URL 전파
        sendToAll("ai-video-urls", nextVideoUrls);
      } catch (error) {
        if (!cancelled) {
          setErrorMsg("AI 영상 정보를 불러오지 못했습니다.");
        }
      }
    };

    fetchVideo();

    return () => {
      cancelled = true;
    };
  }, [roomInfo?.avatarVideoId, roomInfo?.videoId, setVideoUrls, isHost, sendToAll]);

  // 참가자: 호스트가 전파한 AI 영상 URL 수신
  useEffect(() => {
    if (!signalingService?.socket) return;

    const handleAiVideoUrls = (data: any) => {
      const payload = data?.payload ?? data;
      if (!payload) return;

      const idleVideoUrl = payload.idleVideoUrl;
      const poseVideoUrl = payload.poseVideoUrl;

      if (idleVideoUrl || poseVideoUrl) {
        setVideoUrls({
          idleVideoUrl: idleVideoUrl || "/pre_video.webm",
          poseVideoUrl: poseVideoUrl || "/pose_video.webm",
        });
        setErrorMsg(null);
      }
    };

    signalingService.socket.on("ai-video-urls", handleAiVideoUrls);

    return () => {
      signalingService.socket?.off("ai-video-urls", handleAiVideoUrls);
    };
  }, [signalingService, setVideoUrls]);

  // ✅ 공통 촬영 함수 (에러/로딩 안내 포함 + 카운트다운 동기화)
  // 방장만 촬영 가능
  const captureWithCountdown = async () => {
    if (!isHost) {
      setErrorMsg("방장만 촬영할 수 있습니다.");
      return;
    }

    if (countdown.isActive) return;
    
    if (!isCanvasReady) {
      setErrorMsg("캔버스가 준비되지 않았습니다.");
      return;
    }
    
    if (!isBgRemovalReady) {
      setErrorMsg("배경 제거 준비가 완료되지 않았습니다.");
      return;
    }
    
    if (!roomCode) {
      setErrorMsg("방 코드를 찾을 수 없습니다.");
      return;
    }
    
    setErrorMsg(null);
    
    // ✅ 카운트다운 동기화: 모든 참가자에게 전송
    sendToAll("countdown-start", {});
    
    // 카운트다운 시작 (완료 시 촬영 + 업로드)
    photoCapture.capturePhotoWithCountdown();
  };

  // ✅ 촬영 완료 시 자동으로 원본 업로드
  useEffect(() => {
    const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];
    
    if (!latestPhoto || !isHost || !roomCode) return;
    
    // 이미 업로드 중이거나 업로드된 사진이면 스킵
    if (isUploading) return;
    
    const uploadPhoto = async () => {
      try {
        setIsUploading(true);
        setErrorMsg(null);
        
        console.log('[PhotoBoothPage] 원본 이미지 업로드 시작');
        
        // Blob을 File로 변환
        const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        
        // POST /rooms/{roomCode}/cuts - 원본 업로드
        const result = await uploadCutOriginal(roomCode, file);
        
        console.log('[PhotoBoothPage] 원본 이미지 업로드 완료:', result);
        
        // 다른 참가자들에게 촬영 완료 알림
        sendToAll("photo-captured", {
          cutId: result.cutId,
          cutIndex: result.cutIndex,
        });
        
      } catch (error: any) {
        console.error('[PhotoBoothPage] 이미지 업로드 실패:', error);
        setErrorMsg(error.message || "이미지 업로드에 실패했습니다.");
      } finally {
        setIsUploading(false);
      }
    };
    
    uploadPhoto();
  }, [capturedMedia, isHost, roomCode, sendToAll, isUploading]);

  // ✅ 다시 찍기: 마지막 사진 삭제 후 재촬영
  const handleRetake = async () => {
    if (!isHost) {
      setErrorMsg("방장만 다시 찍을 수 있습니다.");
      return;
    }

    if (latestPhoto?.id) {
      removeCapturedMedia(latestPhoto.id);
    }
    
    // Enhanced 이미지도 초기화
    clearEnhancedImage();
    
    // 재촬영 시작
    await captureWithCountdown();
  };

  // 사진 촬영
  const handleCapture = captureWithCountdown;

  // ✅ 사진 꾸미러 가기: 화질 향상 후 다음 페이지로 이동
  const handleGoToDecorate = async () => {
    if (!isHost) {
      setErrorMsg("방장만 다음 단계로 진행할 수 있습니다.");
      return;
    }

    if (!latestPhoto || !roomCode) {
      setErrorMsg("촬영된 사진이 없습니다.");
      return;
    }

    try {
      setErrorMsg(null);
      
      console.log('[PhotoBoothPage] 화질 향상 시작');
      
      // Blob을 File로 변환
      const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      
      // POST /rooms/{roomCode}/cuts/enhance - 화질 향상
      // WebSocket 이벤트로 처리 상태를 받음 (cut-processing, cut-enhanced)
      await uploadCutEnhanced(roomCode, file);
      
      console.log('[PhotoBoothPage] 화질 향상 요청 완료 (WebSocket 이벤트 대기 중)');
      
    } catch (error: any) {
      console.error('[PhotoBoothPage] 화질 향상 실패:', error);
      setErrorMsg(error.message || "화질 향상에 실패했습니다.");
    }
  };

  // ✅ 화질 향상 완료 후 자동으로 다음 페이지 이동
  useEffect(() => {
    if (enhancedImageUrl && isHost) {
      console.log('[PhotoBoothPage] 화질 향상 완료, 페이지 이동 준비');
      
      // 모든 참가자에게 stage-change 전파
      sendToAll("stage-change", { stage: "decorate" });
      nextStage();
      
      // 사진 꾸미기 페이지로 이동
      navigate("/decorate");
    }
  }, [enhancedImageUrl, isHost, sendToAll, nextStage, navigate]);

  // 가장 최근에 촬영한 사진의 썸네일 URL 가져오기
  const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];
  const latestPhotoUrl = latestPhoto?.thumbnailUrl || null;

  // ✅ 버튼 비활성화 조건
  const isCaptureDisabled = countdown.isActive || isUploading || !isHost;
  const isRetakeDisabled = !latestPhotoUrl || isUploading || !isHost;
  const isDecorateDisabled = !latestPhotoUrl || isCutProcessing || !isHost;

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
                  videoUrls={videoUrls}
                  compositionConfig={compositionConfig}
                  countdown={countdown}
                  isCapturing={isCapturing}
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
            onRetake={latestPhotoUrl && isHost ? handleRetake : undefined}
          />
          <PosePreview videoUrl={videoUrls.poseVideoUrl} />
          
          {/* 에러 메시지 */}
          {errorMsg && (
            <div className="w-full text-center text-red-400 text-sm mb-2">
              {errorMsg}
            </div>
          )}
          
          {/* 업로드 중 표시 */}
          {isUploading && (
            <div className="w-full text-center text-blue-400 text-sm mb-2 animate-pulse">
              🔄 이미지 업로드 중...
            </div>
          )}
          
          {/* 화질 향상 중 표시 */}
          {isCutProcessing && (
            <div className="w-full text-center text-blue-400 text-sm mb-2 animate-pulse">
              ✨ 화질 향상 중...
            </div>
          )}
          
          {latestPhotoUrl ? (
            <button
              onClick={handleGoToDecorate}
              disabled={isDecorateDisabled}
              className={`w-full py-4 text-lg font-bold text-white rounded-full transition-all ${
                isDecorateDisabled
                  ? "opacity-50 cursor-not-allowed bg-gray-600"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {isCutProcessing ? "화질 향상 중..." : "사진 꾸미러 가기"}
            </button>
          ) : (
            <button
              onClick={handleCapture}
              disabled={isCaptureDisabled}
              className={`w-full py-4 text-lg font-bold text-white rounded-full transition-all ${
                isCaptureDisabled
                  ? "opacity-50 cursor-not-allowed bg-gray-600"
                  : ""
              }`}
              style={{ 
                backgroundColor: isCaptureDisabled ? undefined : "#2974FF" 
              }}
            >
              {countdown.isActive
                ? `촬영 중... ${countdown.count}`
                : isUploading
                ? "업로드 중..."
                : !isHost
                ? "사진 찍기 (방장만 가능)"
                : "사진 찍기 시작"}
            </button>
          )}
          
          {/* 방장이 아닌 경우 안내 메시지 */}
          {!isHost && (
            <div className="w-full text-center text-gray-400 text-xs">
              방장이 촬영을 진행합니다
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
