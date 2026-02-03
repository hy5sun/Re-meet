import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Home, Volume2 } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import { useBackgroundRemoval } from "@/hooks/useBackgroundRemoval";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import {
  setRoomBackgroundColor,
  uploadRoomBackgroundImage,
  getLatestRoomBackground,
} from "@/api/roomService";

// 음성 감지 hook 예시 (실제 구현 필요)
function useSpeakingUser(roomInfo: any) {
  // 실제로는 오디오 분석 등으로 구현해야 함. 여기선 예시로 첫 참가자만 말하는 것으로 처리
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

  // 상태 관리
  const { roomInfo, isHost } = useRoomStore();
  const { roomCode, currentStage, nextStage, previousStage } =
    useSessionStore();
  // 방 정보 실시간 동기화 (2초마다)
  useRoomInfo(roomCode, 2000);
  // 음성 감지 (실제 구현 필요)
  const speakingUser = useSpeakingUser(roomInfo);
  const [isRunning, setIsRunning] = useState(false);
  // 불필요한 미사용 상태 제거 (bgType, selectedColor, uploadedImage)
  const [latestBg, setLatestBg] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const colorPalette = [
    { id: "white", value: "#ffffff" },
    { id: "pink", value: "#fecaca" },
    { id: "yellow", value: "#fef9c3" },
    { id: "mint", value: "#ccfbf1" },
    { id: "gray", value: "#d1d5db" },
  ];

  // 최신 배경 fetch 및 동기화
  useEffect(() => {
    if (!roomCode) return;
    let mounted = true;
    const fetchBg = async () => {
      try {
        setLoading(true);
        const bg = await getLatestRoomBackground(roomCode);
        if (mounted) setLatestBg(bg);
      } catch (e) {
        if (mounted) setLatestBg(null);
      } finally {
        setLoading(false);
      }
    };
    fetchBg();
    const interval = setInterval(fetchBg, 2000); // 2초마다 동기화
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [roomCode]);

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
  }, []);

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

  // 방장: 단색 선택
  const handleColorSelect = async (color: string) => {
    if (!isHost()) return;
    setLoading(true);
    setError(null);
    try {
      await setRoomBackgroundColor(roomCode!, color);
      // setBgType, setSelectedColor 제거
    } catch (e: any) {
      setError(e.message || "배경 설정 실패");
    } finally {
      setLoading(false);
    }
  };

  // 방장: 이미지 업로드
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isHost()) return;
    setLoading(true);
    setError(null);
    try {
      await uploadRoomBackgroundImage(roomCode!, file);
      // setBgType, setUploadedImage 제거
    } catch (e: any) {
      setError(e.message || "배경 업로드 실패");
    } finally {
      setLoading(false);
    }
  };

  // 단계 이동 (방장만 가능, 게스트는 자동 이동)
  useEffect(() => {
    if (!isHost() && currentStage === "waiting-booth") {
      navigate("/pre-photo/waiting");
    }
  }, [isHost, currentStage, navigate]);

  const handlePrev = () => {
    if (!isHost()) return;
    previousStage();
    navigate(-1); // 또는 단계별 라우팅
  };
  const handleNext = () => {
    if (!isHost()) return;
    nextStage();
    navigate("/pre-photo/waiting");
  };

  // 배경 적용 정보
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
    <div className="h-screen w-screen bg-[#1a1c23] text-white flex flex-col font-spoqa overflow-hidden select-none">
      {/* 상단 헤더 */}
      <div className="relative w-full pt-16 px-16 flex justify-between items-start shrink-0">
        <div className="flex items-center gap-3">
          {/* 음성 UI - 말하는 사람 표시 */}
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
        <h1 className="text-3xl font-bold tracking-tight">
          배경을 선택해 주세요
        </h1>
        <IconButton onClick={() => navigate("/")}>
          <Home className="w-10 h-10 text-[#3b82f6]" />
        </IconButton>
      </div>

      <main className="flex-1 flex items-center justify-between px-12">
        <button
          onClick={handlePrev}
          className={`hover:scale-110 transition-transform ${!isHost() ? "opacity-50 cursor-not-allowed" : ""}`}
          disabled={!isHost()}
        >
          <ChevronLeft className="w-32 h-32 text-white/20 stroke-[1px]" />
        </button>

        <div className="flex items-center gap-12">
          {/* 단색 선택 (방장만 활성화) */}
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
                } ${!isHost() ? "opacity-50 cursor-not-allowed" : ""}`}
                style={{ backgroundColor: color.value }}
                disabled={!isHost()}
              />
            ))}
          </div>

          {/* 중앙 프리뷰 박스 (850x478) */}
          <div className="relative w-212.5 aspect-video rounded-3xl overflow-hidden shadow-2xl border border-white/5 bg-black">
            {renderBg()}

            <video
              ref={videoRef}
              style={{ display: "none" }}
              autoPlay
              playsInline
              muted
            />
            <canvas ref={inputCanvasRef} style={{ display: "none" }} />
            <canvas ref={maskCanvasRef} style={{ display: "none" }} />

            {/* 인물 레이어 (배경제거 캔버스) */}
            <div className="absolute inset-0 z-10 w-full h-full">
              <canvas
                ref={outputCanvasRef}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* 사진 업로드 (방장만 활성화) */}
          <div className="flex flex-col gap-5 items-center z-30">
            <span className="text-lg font-bold text-zinc-500">사진</span>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={!isHost()}
            />
            <button
              onClick={() => isHost() && fileInputRef.current?.click()}
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-all ${
                latestBg?.backgroundType === "UPLOAD"
                  ? "border-blue-500 bg-blue-500/20"
                  : "border-dashed border-zinc-700 bg-zinc-800"
              } ${!isHost() ? "opacity-50 cursor-not-allowed" : ""}`}
              disabled={!isHost()}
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

        <button
          onClick={handleNext}
          className={`hover:scale-110 transition-transform ${!isHost() ? "opacity-50 cursor-not-allowed" : ""}`}
          disabled={!isHost()}
        >
          <ChevronRight className="w-32 h-32 text-white/20 stroke-[1px]" />
        </button>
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
