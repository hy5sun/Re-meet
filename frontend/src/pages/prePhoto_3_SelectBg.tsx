import { getRoomSession } from "@/api/sessionService";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Home, ChevronRight, Volume2, Image as ImageIcon, Palette } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PeerAudio from "@/components/common/PeerAudio";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { useAuthStore } from "@/stores/useAuthStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import StepIndicator from "@/components/common/StepIndicator";
import IconButton from "@/components/common/IconButton";
import {
  setRoomBackgroundColor,
  uploadRoomBackgroundImage,
  getLatestRoomBackground,
} from "@/api/roomService";

// 음성 감지 hook 예시
function useSpeakingUser(roomInfo: any) {
  if (!roomInfo || !roomInfo.participants) return null;
  return roomInfo.participants[0];
}

export default function PrePhotoSelectBg() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const {
    inputCanvasRef,
    maskCanvasRef,
    outputCanvasRef,
    processFrame,
    reset: resetBgRemoval,
    isReady,
  } = useBackgroundRemoval();
  
  const rafIdRef = useRef<number | null>(null);

  // Auth
  const { user, isAuthenticated } = useAuthStore();

  // Room
  const {
    roomInfo,
    myUserId: storeMyUserId,
    setMyUserId,
    setMyNickname,
  } = useRoomStore();

  // Session
  const { roomCode, currentStage, nextStage } = useSessionStore();

  const myUserId = storeMyUserId || user?.id || null;

  // WebRTC
  const {
    isConnected,
    signalingService,
    joinRoom,
    sendToAll,
    sendToOthers,
  } = useWebRTCStore();

  const isHostMemo = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    if (roomInfo.hostId === myUserId) return true;
    const me = roomInfo.participants?.find((p: any) => p.id === myUserId);
    if (me?.isHost) return true;
    if (
      roomInfo.participants?.length === 1 &&
      roomInfo.participants[0].id === myUserId
    )
      return true;
    return false;
  }, [roomInfo, myUserId]);

  useRoomInfo(roomCode, 2000);
  
  useEffect(() => {
    if (!roomCode || !myUserId || !user?.nickname) return;

    joinRoom(roomCode, myUserId, user.nickname).catch(() => {
      alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
    });
  }, [roomCode, myUserId, user?.id, user?.nickname]);

  const speakingUser = useSpeakingUser(roomInfo);
  const [isRunning, setIsRunning] = useState(false);
  const [latestBg, setLatestBg] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  
  const [videoRatio, setVideoRatio] = useState<number>(16 / 9);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);

  const colorPalette = [
    { id: "white", value: "#ffffff" },
    { id: "pink", value: "#fecaca" },
    { id: "yellow", value: "#fef9c3" },
    { id: "mint", value: "#ccfbf1" },
    { id: "gray", value: "#d1d5db" },
    { id: "sky", value: "#e0f2fe" },
  ];

  useEffect(() => {
    if (!roomCode) return;
    let mounted = true;
    const fetchBg = async () => {
      try {
        const bg = await getLatestRoomBackground(roomCode);
        if (mounted) {
          setLatestBg(bg);
        }
      } catch (e) {
        if (mounted) setLatestBg(null);
      }
    };
    fetchBg();
    return () => {
      mounted = false;
    };
  }, [roomCode]);

  useEffect(() => {
    if (!signalingService?.socket || !roomCode) return;

    const handleBackgroundUpdated = async () => {
      try {
        const bg = await getLatestRoomBackground(roomCode);
        setLatestBg(bg);
      } catch (e) {
        console.error("배경 정보 조회 실패:", e);
      }
    };

    signalingService.socket.on("background-updated", handleBackgroundUpdated);

    return () => {
      signalingService.socket?.off("background-updated", handleBackgroundUpdated);
    };
  }, [signalingService, roomCode]);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false,
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && outputCanvasRef.current) {
              const vWidth = videoRef.current.videoWidth;
              const vHeight = videoRef.current.videoHeight;
              
              if (vHeight > 0) {
                setVideoRatio(vWidth / vHeight);
              }

              videoRef.current.width = vWidth;
              videoRef.current.height = vHeight;
              
              if (inputCanvasRef.current) {
                inputCanvasRef.current.width = vWidth;
                inputCanvasRef.current.height = vHeight;
              }
              if (maskCanvasRef.current) {
                maskCanvasRef.current.width = vWidth;
                maskCanvasRef.current.height = vHeight;
              }
              outputCanvasRef.current.width = vWidth;
              outputCanvasRef.current.height = vHeight;
            }
            setIsRunning(true);
            videoRef.current?.play().catch(console.error);
          };
        }
      } catch (err) {
        console.error("카메라 접근 실패:", err);
      }
    };
    startCamera();
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((track) => track.stop());
      }
    };
  }, [inputCanvasRef, maskCanvasRef, outputCanvasRef]);

  useEffect(() => {
    if (!isRunning || !isReady || !videoRef.current) return;

    let cancelled = false;

    const loop = async () => {
      if (cancelled || !videoRef.current) return;
      if (videoRef.current.readyState >= 2) {
        await processFrame(videoRef.current);
      }
      rafIdRef.current = requestAnimationFrame(loop);
    };

    rafIdRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      resetBgRemoval();
    };
  }, [isRunning, isReady, processFrame, resetBgRemoval]);

  const handleColorSelect = async (color: string) => {
    if (!isHostMemo) return;
    setLoading(true);
    setError(null);
    try {
      await setRoomBackgroundColor(roomCode!, color);
      const bg = await getLatestRoomBackground(roomCode!);
      setLatestBg(bg);
      sendToOthers("background-updated", { type: "COLOR", color });
    } catch (e: any) {
      setError(e.message || "배경 설정 실패");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isHostMemo) return;
    setLoading(true);
    setError(null);
    try {
      await uploadRoomBackgroundImage(roomCode!, file);
      const bg = await getLatestRoomBackground(roomCode!);
      setLatestBg(bg);
      sendToOthers("background-updated", { type: "UPLOAD" });
    } catch (e: any) {
      setError(e.message || "배경 업로드 실패");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isHostMemo && currentStage === "waiting-booth") {
      navigate("/pre-photo/waiting");
    }
  }, [isHostMemo, currentStage, navigate]);

  const handleNext = async () => {
    if (!isHostMemo || isNavigating) return;
    if (!roomCode || !myUserId || !user?.nickname) {
      alert("유저 정보 또는 방 코드가 올바르지 않습니다.\n새로고침 후 다시 시도해 주세요.");
      return;
    }
    setIsNavigating(true);
    if (!isConnected || !signalingService) {
      try {
        await joinRoom(roomCode, myUserId, user.nickname);
      } catch {
        alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
        setIsNavigating(false);
        return;
      }
    }
    const session = await getRoomSession(roomCode);
    if (session) {
      const prevRoomInfo = useRoomStore.getState().roomInfo;
      if (prevRoomInfo) {
        const mergedParticipants = prevRoomInfo.participants.map(p => {
          const match = session.participants?.find(sp => sp.nickname === p.nickname || sp.userId === p.id);
          if (match) {
            const merged = {
              ...p,
              id: match.userId,
              isHost: match.host,
            };
            Object.keys(p).forEach(key => {
              if (key !== 'id' && key !== 'isHost' && match[key] !== undefined) {
                merged[key] = match[key];
              }
            });
            return merged;
          }
          return p;
        });
        useRoomStore.getState().setRoomInfo({
          ...prevRoomInfo,
          participants: mergedParticipants,
        });
      }
    }
    sendToAll("stage-change", { stage: "waiting-booth" });
    nextStage();
    navigate("/pre-photo/waiting");
  };

  const renderBg = () => {
    if (loading) {
      return (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/40 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full"
            />
            <p className="text-sky-600 font-bold tracking-widest animate-pulse">APPLYING BACKGROUND...</p>
          </div>
        </div>
      );
    }
    if (latestBg) {
      if (latestBg.backgroundType === "COLOR") {
        return (
          <div
            className="absolute inset-0 z-0 transition-all duration-700 ease-in-out"
            style={{ backgroundColor: latestBg.detail.colorCode }}
          />
        );
      }
      if (latestBg.backgroundType === "UPLOAD") {
        return (
          <div
            className="absolute inset-0 z-0 transition-all duration-700 ease-in-out"
            style={{
              backgroundImage: `url(${latestBg.detail.imageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        );
      }
    }
    return <div className="absolute inset-0 z-0 bg-slate-100" />;
  };

  return (
    <div className="relative h-screen w-screen bg-[#f0f9ff] text-slate-900 flex flex-col font-spoqa overflow-hidden select-none">
      {/* Background Decor - Landing Page Style */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <motion.div
          animate={{ x: [-20, 20, -20], y: [-20, 20, -20], scale: [1, 1.1, 1] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[-10%] h-[60vw] w-[60vw] rounded-full blur-[100px]"
          style={{ background: "radial-gradient(circle, #7dd3fc 0%, transparent 70%)", opacity: 0.4 }}
        />
        <motion.div
          animate={{ x: [20, -20, 20], y: [20, -20, 20] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] right-[-10%] h-[50vw] w-[50vw] rounded-full blur-[100px]"
          style={{ background: "radial-gradient(circle, #0ea5e9 0%, transparent 70%)", opacity: 0.3 }}
        />
      </div>

      <PeerAudio />

      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <StepIndicator type="prePhoto" steps={[]} currentStep={2} />
        <button
          type="button"
          onClick={async () => {
            if (window.confirm("정말 홈으로 이동하시겠습니까? 현재 방에서 나가게 됩니다.")) {
              if (roomCode && typeof useWebRTCStore.getState().leaveRoom === "function") {
                await useWebRTCStore.getState().leaveRoom(roomCode);
              }
              if (typeof useRoomStore.getState().reset === "function") {
                useRoomStore.getState().reset();
              }
              navigate("/");
            }
          }}
          className="text-xl font-medium tracking-tighter text-slate-900/80 hover:text-sky-600 transition-colors"
        >
        </button>
      </nav>

      {/* Header */}
      <header className="relative w-full pt-24 px-12 flex justify-between items-center shrink-0 z-50">
        <div className="flex items-center gap-4">
        </div>

        <div className="flex flex-col items-center mb-10">
            <h1 className="text-3xl font-light tracking-tight text-slate-600 mb-2">
                배경 선택
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              이곳에서는 호스트만 배경을 변경할 수 있습니다.
            </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.1, rotate: -5 }}
          whileTap={{ scale: 0.9 }}
          onClick={async () => {
            if (window.confirm("정말 홈으로 이동하시겠습니까? 현재 방에서 나가게 됩니다.")) {
              if (roomCode && typeof useWebRTCStore.getState().leaveRoom === "function") {
                await useWebRTCStore.getState().leaveRoom(roomCode);
              }
              if (typeof useRoomStore.getState().reset === "function") {
                useRoomStore.getState().reset();
              }
              navigate("/");
            }
          }}
        >
        </motion.button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center w-full px-12 z-10">
        <div className="flex items-center gap-10 max-w-7xl w-full">
          
          {/* Left: Color Palette Glass Card */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-6 items-center p-6 bg-white/30 backdrop-blur-2xl border border-white/60 rounded-[2.5rem] shadow-xl shadow-sky-200/5"
          >
            <div className="p-3 bg-white/50 rounded-2xl shadow-inner ring-1 ring-white/60">
                <Palette size={24} className="text-sky-500" />
            </div>
            <div className="flex flex-col gap-4">
                {colorPalette.map((color) => (
                <motion.button
                    key={color.id}
                    whileHover={isHostMemo ? { scale: 1.2 } : {}}
                    whileTap={isHostMemo ? { scale: 0.9 } : {}}
                    onClick={() => handleColorSelect(color.value)}
                    className={`w-10 h-10 rounded-full shadow-md transition-all ring-offset-4 ring-offset-[#f0f9ff] ${
                    latestBg?.backgroundType === "COLOR" &&
                    latestBg.detail.colorCode === color.value
                        ? "ring-2 ring-sky-400 scale-110"
                        : "ring-0"
                    } ${!isHostMemo ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}`}
                    style={{ backgroundColor: color.value }}
                    disabled={!isHostMemo}
                />
                ))}
            </div>
          </motion.div>

          {/* Center: Preview Box */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col items-center"
          >
            <div 
                className="relative w-full rounded-[3rem] overflow-hidden shadow-2xl shadow-sky-200/20 border-12 border-white bg-white flex items-center justify-center transition-all duration-500"
                style={{ aspectRatio: videoRatio }}
            >
                {renderBg()}

                <video ref={videoRef} className="hidden" autoPlay playsInline muted />
                <canvas ref={inputCanvasRef} className="hidden" />
                <canvas ref={maskCanvasRef} className="hidden" />

                <div className="absolute inset-0 z-10 w-full h-full">
                <canvas
                    ref={outputCanvasRef}
                    className="w-full h-full object-contain scale-x-[-1]"
                />
                </div>
            </div>
          </motion.div>

          {/* Right: Upload & Next */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-8 items-center"
          >
            {/* Upload Glass Card */}
            <div className="flex flex-col gap-6 items-center p-6 bg-white/30 backdrop-blur-2xl border border-white/60 rounded-[2.5rem] shadow-xl shadow-sky-200/5">
                <div className="p-3 bg-white/50 rounded-2xl shadow-inner ring-1 ring-white/60">
                    <ImageIcon size={24} className="text-sky-500" />
                </div>
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={!isHostMemo}
                />
                <motion.button
                    whileHover={isHostMemo ? { scale: 1.05 } : {}}
                    whileTap={isHostMemo ? { scale: 0.95 } : {}}
                    onClick={() => isHostMemo && fileInputRef.current?.click()}
                    className={`group relative w-20 h-20 rounded-3xl flex items-center justify-center border-2 transition-all overflow-hidden ${
                        latestBg?.backgroundType === "UPLOAD"
                        ? "border-sky-400 bg-sky-50"
                        : "border-dashed border-sky-200 bg-white/50"
                    } ${!isHostMemo ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}`}
                    disabled={!isHostMemo}
                >
                    {latestBg?.backgroundType === "UPLOAD" ? (
                        <div
                            className="w-full h-full bg-cover bg-center"
                            style={{ backgroundImage: `url(${latestBg.detail.imageUrl})` }}
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center">
                            <span className="text-sky-500 text-2xl font-light">+</span>
                        </div>
                    )}
                </motion.button>
            </div>

            {/* Next Button */}
            <motion.button
                whileHover={isHostMemo && !isNavigating ? { scale: 1.1, x: 5 } : {}}
                whileTap={isHostMemo && !isNavigating ? { scale: 0.9 } : {}}
                onClick={handleNext}
                className={`p-8 rounded-full transition-all ${
                    !isHostMemo || isNavigating 
                    ? "opacity-20 cursor-not-allowed" 
                    : "bg-sky-500 text-white shadow-lg shadow-sky-200 hover:bg-sky-600"
                }`}
                disabled={!isHostMemo || isNavigating}
            >
                <ChevronRight className="w-10 h-10 stroke-[2.5px]" />
            </motion.button>
          </motion.div>
        </div>
      </main>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute bottom-28 left-1/2 -translate-x-1/2 bg-red-50/80 backdrop-blur-md text-red-500 border border-red-100 px-8 py-3 rounded-2xl shadow-xl z-50 font-medium text-sm"
            >
                {error}
            </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 py-10 text-center text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400/60">
      </div>
    </div>
  );
}