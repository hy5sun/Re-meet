import React, { useRef, useEffect, useState, useMemo } from "react";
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
import { getLatestBackground } from "@/api/backgroundService";
import { uploadCutOriginal, uploadCutEnhanced, getRoomCuts } from "@/api/roomService";
import { getRoomSession } from "@/api/sessionService";
import { getAvatarVideo, getAvatarDetail } from "@/api/avatarService";
import { motion, AnimatePresence } from "framer-motion"; // 부드러운 UI용

export const PhotoBoothPage: React.FC = () => {
  // --- [로직 보존 영역: 수정 금지] ---
  const { user, isAuthenticated } = useAuthStore();
  const { myUserId: storeMyUserId, setMyUserId, setMyNickname, roomInfo } = useRoomStore();
  const { roomCode, nextStage, currentStage } = useSessionStore();
  const { peers, sendToAll, signalingService, sendCountdownStart } = useWebRTCStore();
  const [avatarName, setAvatarName] = useState<string>("AI 메이트");
  
  const {
    setLayers, compositionConfig, capturedMedia, countdown, videoUrls,
    isCapturing, isCutProcessing, enhancedImageUrl, removeCapturedMedia,
    clearEnhancedImage, setVideoUrls, latestCutUrl, setLatestCutUrl,
    setBackground, background,
  } = usePhotoBoothStore();

  useEffect(() => {
    // roomInfo나 session에서 ID를 가져와 상세 정보(이름) 조회
    const avatarId = (roomInfo as any)?.avatarId || useSessionStore.getState().selectedAvatarId;
    if (avatarId) {
      getAvatarDetail(avatarId).then(data => {
        if (data?.name) setAvatarName(data.name);
      });
    }
  }, [roomInfo]);

  useEffect(() => {
    if (!roomCode) return;
    let cancelled = false;
    const fetchBackground = async () => {
      let bg = await getLatestBackground(roomCode);
      if (!bg) { bg = await getLatestBackground(roomCode); }
      if (!bg) {
        bg = {
          id: 'default-bg', roomId: roomCode, backgroundType: 'COLOR',
          detail: { colorCode: '#fff' }, createdAt: new Date().toISOString(),
        };
      }
      if (!cancelled) setBackground(bg);
    };
    fetchBackground();
    return () => { cancelled = true; };
  }, [roomCode, setBackground]);

  const { myUserId: webrtcMyUserId, isConnected, joinRoom } = useWebRTCStore();
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  const isHost = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    return roomInfo.hostId === myUserId;
  }, [roomInfo, myUserId]);

  const participantIds = useMemo(() => {
    const ids = new Set<string>();
    Object.values(peers).forEach((peer: any) => { if (peer.id) ids.add(peer.id); });
    roomInfo?.participants?.forEach((p: any) => { if (p.id) ids.add(p.id); });
    if (myUserId) ids.add(myUserId);
    return Array.from(ids).sort().join(',');
  }, [peers, roomInfo?.participants, myUserId]);

  useEffect(() => {
    if (!myUserId) return;
    const existingLayers = usePhotoBoothStore.getState().layers;
    const existingIds = new Set(existingLayers.map(l => l.id));
    const currentIds = new Set(participantIds.split(',').filter(Boolean));
    currentIds.add('ai-companion');
    const isSameSet = existingIds.size === currentIds.size && [...existingIds].every(id => currentIds.has(id));
    
    if (isSameSet && existingLayers.length > 0) {
      const layerInfos = existingLayers.map((layer) => {
        let type: 'user' | 'bg' | 'ai' = 'user';
        if (layer.id === 'bg') type = 'bg';
        else if (layer.id === 'ai-companion' || layer.id === 'ai-video' || layer.id === 'ai-background') type = 'ai';
        return { userId: layer.id, type, nickname: layer.name, zIndex: layer.zIndex };
      });
      useWebRTCStore.setState({ layers: layerInfos });
      return;
    }

    // "AI 메이트" 하드코딩된 부분을 avatarName 변수로 교체
    const aiLayer = { 
      id: 'ai-companion', 
      name: avatarName, // [수정] "AI 메이트" -> avatarName
      type: 'background' as const, 
      zIndex: 0, 
      x: compositionConfig.companionX, 
      y: compositionConfig.companionY, 
      width: compositionConfig.companionWidth, 
      height: compositionConfig.companionHeight 
    };
    const myLayer = { id: myUserId, name: user?.nickname || '나', type: 'user' as const, zIndex: 0, x: compositionConfig.userX, y: compositionConfig.userY, width: compositionConfig.userWidth, height: compositionConfig.userHeight };
    const otherIds = Array.from(currentIds).filter(id => id !== myUserId && id !== 'ai-companion');
    const peerLayers = otherIds.map((id, index) => {
      const peer = peers[id] as any;
      const participant = roomInfo?.participants?.find((p: any) => p.id === id);
      return { id, name: peer?.nickname || participant?.nickname || `참가자 ${index + 1}`, type: 'user' as const, zIndex: 0, x: compositionConfig.userX, y: compositionConfig.userY, width: compositionConfig.userWidth, height: compositionConfig.userHeight };
    });
    const allLayers = [aiLayer, myLayer, ...peerLayers];
    allLayers.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const layersWithZIndex = allLayers.map((layer, idx) => ({ ...layer, zIndex: idx + 1 }));
    setLayers(layersWithZIndex);
    const layerInfos = layersWithZIndex.map((layer) => {
      let type: 'user' | 'bg' | 'ai' = 'user';
      if (layer.id === 'bg') type = 'bg';
      else if (layer.id === 'ai-companion' || layer.id === 'ai-video' || layer.id === 'ai-background') type = 'ai';
      return { userId: layer.id, type, nickname: layer.name, zIndex: layer.zIndex };
    });
    useWebRTCStore.setState({ layers: layerInfos });
  }, [participantIds, myUserId, user, compositionConfig, setLayers, peers, roomInfo?.participants]);

  useEffect(() => {
    if (!isAuthenticated || !user || !myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);
  
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isBgRemovalReady, setIsBgRemovalReady] = useState(false);
  const photoCapture = usePhotoCapture(canvasRef);
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEnhanceFailed, setIsEnhanceFailed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedPhotoId, setUploadedPhotoId] = useState<string | null>(null);

  const handleCanvasReady = (canvas: HTMLCanvasElement) => { canvasRef.current = canvas; setIsCanvasReady(true); };
  const handleBgRemovalReady = (ready: boolean) => { setIsBgRemovalReady(ready); };

  const handleResetLayer = (layerId: string) => {
    console.log('[PhotoBoothPage] 레이어 초기화:', layerId);
    const { sendMove, sendResize, sendAILayer } = useWebRTCStore.getState();
    if (layerId === myUserId) {
      const initialX = compositionConfig.userX; const initialY = compositionConfig.userY;
      const initialWidth = compositionConfig.userWidth; const initialHeight = compositionConfig.userHeight;
      sendMove(initialX, initialY); sendResize(initialWidth, initialHeight);
    } else if ((layerId === 'ai-video' || layerId === 'ai-companion' || layerId === 'ai-background') && isHost) {
      const initialX = compositionConfig.companionX; const initialY = compositionConfig.companionY;
      const initialWidth = compositionConfig.companionWidth; const initialHeight = compositionConfig.companionHeight;
      sendAILayer('ai-video', initialX, initialY, initialWidth, initialHeight);
    }
  };

  useEffect(() => {
    if (!isHost) return;
    const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId;
    if (!avatarVideoId) return;
    let cancelled = false;
    const fetchVideo = async () => {
      try {
        const data = await getAvatarVideo(avatarVideoId);
        if (cancelled) return;
        if (data.status === "FAILED") { setVideoUrls({ idleVideoUrl: "/pre_video.webm", poseVideoUrl: "/pose_video.webm" }); return; }
        if (data.status !== "COMPLETED") { setErrorMsg("AI 영상이 아직 준비되지 않았습니다."); return; }
        const nextVideoUrls = { idleVideoUrl: data.idlePoseUrl || "/pre_video.webm", poseVideoUrl: data.actionPoseUrl || "/pose_video.webm" };
        setVideoUrls(nextVideoUrls); sendToAll("ai-video-urls", nextVideoUrls);
      } catch { if (!cancelled) setVideoUrls({ idleVideoUrl: "/pre_video.webm", poseVideoUrl: "/pose_video.webm" }); }
    };
    fetchVideo();
    return () => { cancelled = true; };
  }, [roomInfo?.avatarVideoId, roomInfo?.videoId, setVideoUrls, isHost, sendToAll]);

  useEffect(() => {
    if (!signalingService?.socket) return;
    const handleAiVideoUrls = (data: any) => {
      const payload = data?.payload ?? data;
      if (!payload) return;
      if (payload.idleVideoUrl || payload.poseVideoUrl) {
        setVideoUrls({ idleVideoUrl: payload.idleVideoUrl || "/pre_video.webm", poseVideoUrl: payload.poseVideoUrl || "/pose_video.webm" });
      }
    };
    signalingService.socket.on("ai-video-urls", handleAiVideoUrls);
    return () => { signalingService.socket?.off("ai-video-urls", handleAiVideoUrls); };
  }, [signalingService, setVideoUrls]);

  useEffect(() => {
    if (isHost) return;
    const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId;
    if (!avatarVideoId) return;
    if (videoUrls.idleVideoUrl !== "/pre_video.webm") return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const currentUrls = usePhotoBoothStore.getState().videoUrls;
      if (currentUrls.idleVideoUrl !== "/pre_video.webm") return;
      try {
        const data = await getAvatarVideo(avatarVideoId);
        if (cancelled) return;
        if (data.status === "COMPLETED") { setVideoUrls({ idleVideoUrl: data.idlePoseUrl || "/pre_video.webm", poseVideoUrl: data.actionPoseUrl || "/pose_video.webm" }); }
      } catch {}
    }, 3000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isHost, roomInfo?.avatarVideoId, roomInfo?.videoId, videoUrls.idleVideoUrl, setVideoUrls]);

  const captureWithCountdown = async () => {
    if (!isHost || countdown.isActive || !isCanvasReady || !isBgRemovalReady || !roomCode) {
      if (!isHost) setErrorMsg("방장만 촬영할 수 있습니다.");
      return;
    }
    setErrorMsg(null);
    sendCountdownStart();
    photoCapture.capturePhotoWithCountdown();
  };

  useEffect(() => {
    const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];
    if (!latestPhoto || !isHost || !roomCode || isUploading || latestPhoto.id === uploadedPhotoId) return;
    const uploadPhoto = async () => {
      try {
        setIsUploading(true); setErrorMsg(null);
        const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const result = await uploadCutOriginal(roomCode, file);
        setUploadedPhotoId(latestPhoto.id);
        const cutsData = await getRoomCuts(roomCode);
        const imageUrl = cutsData?.imageUrl || cutsData?.originalUrl;
        if (imageUrl) {
          setLatestCutUrl(imageUrl);
          sendToAll("photo-captured", { cutId: result.cutId, cutIndex: result.cutIndex, imageUrl: imageUrl });
        }
      } catch (error: any) { setErrorMsg(error.message || "이미지 업로드에 실패했습니다."); }
      finally { setIsUploading(false); }
    };
    uploadPhoto();
  }, [capturedMedia, isHost, roomCode, sendToAll, isUploading, setLatestCutUrl, uploadedPhotoId]);

  const handleRetake = async () => {
    if (!isHost) return;
    const latestPhoto = capturedMedia.filter((m: any) => m.type === "photo")[0];
    if (latestPhoto?.id) removeCapturedMedia(latestPhoto.id);
    clearEnhancedImage(); setLatestCutUrl(null); setUploadedPhotoId(null);
    await captureWithCountdown();
  };

  const handleGoToDecorate = async () => {
    const latestPhoto = capturedMedia.filter((m) => m.type === "photo")[0];
    if (!isHost || !latestPhoto || !roomCode) return;
    try {
      setErrorMsg(null); setIsEnhanceFailed(false);
      const session = await getRoomSession(roomCode);
      if (session) {
        const prevRoomInfo = useRoomStore.getState().roomInfo;
        if (prevRoomInfo) {
          const mergedParticipants = prevRoomInfo.participants.map(p => {
            const match = session.participants?.find(sp => sp.nickname === p.nickname || sp.userId === p.id);
            if (match) {
              const merged = { ...p, id: match.userId, isHost: match.host };
              Object.keys(p).forEach(key => { if (key !== 'id' && key !== 'isHost' && match[key] !== undefined) { merged[key] = match[key]; } });
              return merged;
            }
            return p;
          });
          useRoomStore.getState().setRoomInfo({ ...prevRoomInfo, participants: mergedParticipants });
        }
      }
      const file = new File([latestPhoto.blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
      await uploadCutEnhanced(roomCode, file);
    } catch (error: any) {
      setErrorMsg(error.message || "화질 향상에 실패했습니다.");
      setIsEnhanceFailed(true);
    }
  };

  useEffect(() => {
    if (!isHost || !enhancedImageUrl || currentStage === "decorate") return;
    setErrorMsg(null); sendToAll("stage-change", { stage: "decorate" }); nextStage();
  }, [enhancedImageUrl, isHost, currentStage, sendToAll, nextStage]);

  useEffect(() => {
    if (!signalingService?.socket) return;
    const handleStageChange = (data: any) => {
      const payload = data?.payload ?? data;
      if (payload?.stage && payload.stage !== currentStage) { useSessionStore.getState().setStage(payload.stage); }
    };
    signalingService.socket.on("stage-change", handleStageChange);
    return () => { signalingService.socket?.off("stage-change", handleStageChange); };
  }, [signalingService, currentStage]);

  useEffect(() => {
    if (isHost) {
      const stageToRoute: Record<string, string> = { "decorate": "/after-photo/decorate", "result": "/after-photo/download" };
      const route = stageToRoute[currentStage];
      if (route && window.location.pathname !== route) navigate(route);
    } else {
      if (currentStage === "decorate" && latestCutUrl && window.location.pathname !== "/after-photo/decorate") navigate("/after-photo/decorate");
      if (currentStage === "result" && latestCutUrl && window.location.pathname !== "/after-photo/download") navigate("/after-photo/download");
    }
  }, [currentStage, latestCutUrl, isHost, navigate]);

  const latestPhoto = capturedMedia.filter((m: any) => m.type === "photo")[0];
  const latestPhotoUrl = latestCutUrl || latestPhoto?.thumbnailUrl || null;
  const isCaptureDisabled = countdown.isActive || isUploading || !isHost;
  const isDecorateDisabled = !latestPhotoUrl || isCutProcessing || !isHost;

  // --- [디자인 적용 영역 시작] ---
  return (
    <div className="relative h-screen overflow-x-hidden bg-[#f0f9ff] text-slate-900 flex flex-col p-5">
      {/* 백그라운드 애니메이션 (레퍼런스 효과) */}
      <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center">
        <motion.div animate={{ x: [-80, 80, -80], y: [-40, 40, -40], scale: [1, 1.2, 1] }} transition={{ duration: 10, repeat: Infinity }} className="absolute h-[50vw] w-[50vw] rounded-full blur-[100px] opacity-40" style={{ background: "radial-gradient(circle, #0ea5e9 0%, #7dd3fc 70%)" }} />
      </div>

      <main className="relative z-10 flex-1 max-w-350 mx-auto w-full grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12 items-start">
        <div className="flex flex-col items-center justify-center w-full space-y-3">
          {/* Layer Manager - Glassmorphism */}
          <div className="w-full max-w-3xl px-4">
            <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-4xl p-4 shadow-xl shadow-sky-200/5">
              <LayerManager onResetLayer={handleResetLayer} />
            </div>
          </div>

          {/* Canvas - Modern White Border */}
          <div className="w-full max-w-3xl">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-5 md:p-8 rounded-[3rem] shadow-2xl shadow-sky-200/20 border border-white">
              <div className="relative aspect-4/3 bg-slate-50 rounded-4xl overflow-hidden shadow-inner ring-1 ring-slate-100">
                <CompositionCanvas
                  videoUrls={videoUrls}
                  compositionConfig={compositionConfig}
                  countdown={countdown}
                  isCapturing={isCapturing}
                  isActive={currentStage === "booth"}
                  onCanvasReady={handleCanvasReady}
                  onBgRemovalReady={handleBgRemovalReady}
                  background={background}
                />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="h-full flex flex-col">
          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-3 bg-white/30 backdrop-blur-3xl border border-white/60 p-8 rounded-[3rem] shadow-xl shadow-sky-200/10 h-full justify-start">
            <div className="space-y-1 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-600">PHOTO BOOTH</span>
              <h2 className="text-xl font-light text-slate-800">촬영 미리보기</h2>
            </div>

            <PhotoPreview image={latestPhotoUrl} onRetake={latestPhotoUrl && isHost ? handleRetake : undefined} />
            
            <PosePreview videoUrl={videoUrls.poseVideoUrl} />

            {/* 1. mt-4 컨테이너를 relative로 설정하여 알림창의 기준점이 되게 합니다. */}
            <div className="mt-4 relative">
              
              {/* 알림 & 처리 중 메시지 영역: absolute를 주어 레이아웃을 밀어내지 않게 합니다. */}
              <AnimatePresence>
                {(errorMsg || isUploading || isCutProcessing) && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    exit={{ opacity: 0, y: 10 }}
                    // 핵심: absolute bottom-full을 사용하여 버튼 위에 띄웁니다.
                    className="absolute bottom-full left-0 right-0 mb-4 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-sky-100 shadow-2xl z-20 text-sm space-y-2"
                  >
                    {/* {errorMsg && <div className="text-red-500 font-medium">⚠️ {errorMsg} {isEnhanceFailed && <button onClick={handleGoToDecorate} className="ml-2 underline text-sky-600">다시 시도</button>}</div>} */}
                    {isCutProcessing && <div className="text-sky-800 font-medium animate-pulse">✨ 화질 향상 중... 잠시만 기다려 주세요!</div>}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 메인 버튼: 위치가 고정됩니다. */}
              {latestPhotoUrl ? (
                <button 
                  onClick={handleGoToDecorate} 
                  disabled={isDecorateDisabled} 
                  className={`w-full py-5 text-lg font-bold text-white rounded-2xl transition-all duration-300 shadow-lg bg-slate-800 ${isDecorateDisabled ? "opacity-50" : "hover:scale-[1.02]"}`}
                >
                  {isCutProcessing ? "처리 중..." : "사진 꾸미러 가기"}
                </button>
              ) : (
                <button 
                  onClick={captureWithCountdown} 
                  disabled={isCaptureDisabled} 
                  className={`w-full py-5 text-lg font-bold text-white rounded-2xl transition-all duration-300 shadow-xl bg-sky-500 ${isCaptureDisabled ? "opacity-50" : "hover:scale-[1.02]"}`}
                >
                  {countdown.isActive ? `READY... ${countdown.count}` : isUploading ? "업로드 중..." : !isHost ? "방장 대기 중" : "사진 촬영 시작"}
                </button>
              )}
              
              {!isHost && <p className="text-center text-slate-400 text-xs mt-4 font-medium italic">* 방장이 촬영을 진행합니다</p>}
            </div>
          </motion.div>
        </aside>
      </main>
    </div>
  );
}