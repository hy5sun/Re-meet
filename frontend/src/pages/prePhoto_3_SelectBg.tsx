import { getRoomSession } from "@/api/sessionService";
// src/pages/prePhoto_3_SelectBg.tsx 참고용 페이지
import React, { useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Home, ChevronRight, Volume2 } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import PeerAudio from "@/components/common/PeerAudio";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { useAuthStore } from "@/stores/useAuthStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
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
  
  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!roomCode || !myUserId || !user?.nickname) return;

    joinRoom(roomCode, myUserId, user.nickname).catch(() => {
      alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- joinRoom은 store 함수로 매번 새 참조, 포함 시 무한 재실행
  }, [roomCode, myUserId, user?.id, user?.nickname]);

  const speakingUser = useSpeakingUser(roomInfo);
  const [isRunning, setIsRunning] = useState(false);
  const [latestBg, setLatestBg] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  
  // [수정] 비디오 비율 관리를 위한 state 추가 (기본값 16:9)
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
  ];

  // 최신 배경 fetch (초기 로딩만)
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

  // WebSocket 이벤트 수신: 다른 참가자가 배경을 변경하면 알림 받음
  useEffect(() => {
    if (!signalingService?.socket || !roomCode) return;

    const handleBackgroundUpdated = async () => {
      console.log("📨 background-updated 이벤트 수신");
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

  // 카메라 시작 및 해상도 설정
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 }, // HD 해상도 요청
          audio: false,
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && outputCanvasRef.current) {
              const vWidth = videoRef.current.videoWidth;
              const vHeight = videoRef.current.videoHeight;
              
              // [수정] 실제 비디오 비율 계산하여 state 업데이트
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

  // 배경제거 프레임 처리 루프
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

  // 방장 기능: 배경 변경
  const handleColorSelect = async (color: string) => {
    if (!isHostMemo) return;
    setLoading(true);
    setError(null);
    try {
      await setRoomBackgroundColor(roomCode!, color);
      // 본인 화면 업데이트
      const bg = await getLatestRoomBackground(roomCode!);
      setLatestBg(bg);
      // 다른 참가자에게 이벤트 전송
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
      // 본인 화면 업데이트
      const bg = await getLatestRoomBackground(roomCode!);
      setLatestBg(bg);
      // 다른 참가자에게 이벤트 전송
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

  // Next 버튼: 연결 상태 체크 후 stage-change 전파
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
    // --- [NEW] stage 전환 전 session 동기화 ---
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
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-900/90">
          <p className="text-zinc-400 font-bold animate-pulse text-xl">
            🔄 배경 적용 중...
          </p>
        </div>
      );
    }
    if (latestBg) {
      if (latestBg.backgroundType === "COLOR") {
        return (
          <div
            className="absolute inset-0 z-0 transition-all duration-500"
            style={{ backgroundColor: latestBg.detail.colorCode }}
          />
        );
      }
      if (latestBg.backgroundType === "UPLOAD") {
        return (
          <div
            className="absolute inset-0 z-0 transition-all duration-500"
            style={{
              backgroundImage: `url(${latestBg.detail.imageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        );
      }
    }
    return <div className="absolute inset-0 z-0 bg-black" />;
  };

  return (
    <div className="h-screen w-screen bg-[#f0f9ff] text-white flex flex-col font-spoqa overflow-hidden select-none">
      <PeerAudio />
      {/* 상단 헤더 */}
      <div className="relative w-full pt-16 px-16 flex justify-between items-start shrink-0 z-50">
        <div className="flex items-center gap-3">
          {speakingUser ? (
            <>
              <span className="text-2xl font-bold">
                {speakingUser.nickname}
              </span>
              <Volume2 className="w-7 h-7 text-blue-400 animate-pulse" />
            </>
          ) : (
            <span className="text-2xl font-bold text-zinc-400">대기 중</span>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight absolute left-1/2 -translate-x-1/2">
          배경을 선택해 주세요
        </h1>
        <IconButton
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
          <Home className="w-10 h-10 text-[#3b82f6]" />
        </IconButton>
      </div>

      {/* 메인 콘텐츠 영역: 3단 구조 (좌측Spacer - 중앙콘텐츠 - 우측버튼) */}
      <main className="flex-1 flex items-center w-full px-12">
        {/* 1. 좌측 여백 */}
        <div className="flex-1 min-w-32"></div>

        {/* 2. 중앙 콘텐츠 (단색선택 - 프리뷰 - 사진업로드) */}
        <div className="flex-none flex items-center gap-12 justify-center">
          {/* 단색 선택 */}
          <div className="flex flex-col gap-5 items-center z-30">
            <span className="text-lg font-bold text-zinc-500">단색</span>
            {colorPalette.map((color) => (
              <button
                key={color.id}
                onClick={() => handleColorSelect(color.value)}
                className={`w-12 h-12 rounded-full border-4 transition-all ${
                  latestBg?.backgroundType === "COLOR" &&
                  latestBg.detail.colorCode === color.value
                    ? "border-blue-500 scale-110"
                    : "border-transparent"
                } ${!isHostMemo ? "opacity-50 cursor-not-allowed" : ""}`}
                style={{ backgroundColor: color.value }}
                disabled={!isHostMemo}
              />
            ))}
          </div>

          {/* 중앙 프리뷰 박스 (수정됨: aspect-video 제거 및 동적 비율 적용) */}
          <div 
            className="relative w-212.5 max-w-full rounded-3xl overflow-hidden shadow-2xl border border-white/5 bg-black flex items-center justify-center"
            style={{ aspectRatio: videoRatio }}
          >
            {renderBg()}

            <video
              ref={videoRef}
              className="hidden" // 비디오 요소는 숨김 (캔버스에 그리기 때문)
              autoPlay
              playsInline
              muted
            />
            {/* 내부 처리용 캔버스 (숨김) */}
            <canvas ref={inputCanvasRef} className="hidden" />
            <canvas ref={maskCanvasRef} className="hidden" />

            {/* 최종 출력 캔버스 */}
            <div className="absolute inset-0 z-10 w-full h-full">
              <canvas
                ref={outputCanvasRef}
                className="w-full h-full object-contain scale-x-[-1]" // object-contain으로 변경하여 늘어짐 방지
              />
            </div>
          </div>

          {/* 사진 업로드 */}
          <div className="flex flex-col gap-5 items-center z-30">
            <span className="text-lg font-bold text-zinc-500">사진</span>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={!isHostMemo}
            />
            <button
              onClick={() => isHostMemo && fileInputRef.current?.click()}
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-all ${
                latestBg?.backgroundType === "UPLOAD"
                  ? "border-blue-500 bg-blue-500/20"
                  : "border-dashed border-zinc-700 bg-zinc-800"
              } ${!isHostMemo ? "opacity-50 cursor-not-allowed" : ""}`}
              disabled={!isHostMemo}
            >
              {latestBg?.backgroundType === "UPLOAD" ? (
                <div
                  className="w-full h-full rounded-xl bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${latestBg.detail.imageUrl})`,
                  }}
                />
              ) : (
                <div className="w-8 h-8 bg-zinc-500 rounded-md" />
              )}
            </button>
          </div>
        </div>

        {/* 3. 우측 Next 버튼 영역 */}
        <div className="flex-1 flex justify-end min-w-32">
          <button
            onClick={handleNext}
            className={`hover:scale-110 transition-transform ${!isHostMemo || isNavigating ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={!isHostMemo || isNavigating}
          >
            <ChevronRight className="w-32 h-32 text-white/20 stroke-[1px]" />
          </button>
        </div>
      </main>

      {error && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-2 rounded-xl z-50">
          {error}
        </div>
      )}
      <footer className="h-20 shrink-0" />
    </div>
  );
}