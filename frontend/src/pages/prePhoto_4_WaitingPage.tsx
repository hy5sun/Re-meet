﻿﻿﻿import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { getRoomInfo } from "@/api/roomService";
import { getAvatarVideoStatus } from "@/api/avatarService";
import type { AvatarVideoStatusResponse } from "@/types/avatar";

export default function PrePhotoWaitingPage() {
  const navigate = useNavigate();

  // Auth
  const { user, isAuthenticated } = useAuthStore();

  // Room
  const {
    roomInfo,
    setRoomInfo,
    myUserId: storeMyUserId,
    setMyUserId,
    setMyNickname,
  } = useRoomStore();

  // Session
  const { roomCode, currentStage } = useSessionStore();

  // WebRTC
  const {
    myUserId: webrtcMyUserId,
    isConnected,
    signalingService,
    joinRoom,
    sendToAll,
  } = useWebRTCStore();

  // myUserId 우선순위 (WebRTCStore, RoomStore, Auth)
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  // AI 영상 상태
  const [videoStatus, setVideoStatus] =
    useState<AvatarVideoStatusResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Room Info (주기적 갱신 X, WebSocket 의존)
  useRoomInfo(roomCode, 0);

  // 방 정보가 없으면 조회 (videoId 확인용)
  useEffect(() => {
    if (!roomCode || roomInfo) return;

    const fetchRoom = async () => {
      try {
        const info = await getRoomInfo(roomCode);
        setRoomInfo(info);
      } catch (error) {
        setErrorMsg("방 정보를 불러오지 못했습니다.");
      }
    };

    fetchRoom();
  }, [roomCode, roomInfo, setRoomInfo]);

  // AI 영상 상태 조회 (5초 간격)
  // 명세/구현 필드명 모두 대응 (avatarVideoId | videoId)
  useEffect(() => {
    const videoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId ?? null;

    console.log("[WaitingPage] roomInfo:", roomInfo);
    console.log("[WaitingPage] videoId:", videoId);

    if (!videoId) {
      console.log("[WaitingPage] videoId 없음 - 폴링 스킵");
      return;
    }

    let cancelled = false;

    const fetchStatus = async () => {
      try {
        console.log("[WaitingPage] 영상 상태 조회 중:", videoId);
        const data = await getAvatarVideoStatus(videoId);
        console.log("[WaitingPage] 영상 상태 응답:", data);
        if (!cancelled) {
          setVideoStatus(data);
          setErrorMsg(null);
        }
      } catch (error) {
        console.error("[WaitingPage] 영상 상태 조회 실패:", error);
        if (!cancelled) {
          setVideoStatus({
            status: "PROCESSING",
            idlePoseUrl: null,
            actionPoseUrl: null,
          });
        }
      }
    };

    fetchStatus();
    const timer = setInterval(fetchStatus, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [roomInfo?.avatarVideoId, roomInfo?.videoId]);

  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!roomCode || !myUserId || !user || !user.nickname) return;
    if (!isConnected) {
      joinRoom(roomCode, myUserId, user.nickname).catch(() => {
        alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
      });
    }
  }, [roomCode, myUserId, user, isConnected, joinRoom]);

  // (중복 선언 제거)

  // isHost를 useMemo로 캐싱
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

  // 초기화: 내 정보 store에 반영
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);

  // 스테이지 변경 감지: booth로 이동
  useEffect(() => {
    console.log("[WaitingPage] currentStage:", currentStage);
    console.log("[WaitingPage] videoStatus:", videoStatus);

   if (currentStage !== "booth" && currentStage !== "waiting-booth") return;

    if (videoStatus?.status === "COMPLETED") {
      console.log("[WaitingPage] COMPLETED - /booth로 이동");
      navigate("/booth");
      return;
    }

    if (videoStatus?.status === "FAILED") {
      console.log("[WaitingPage] FAILED");
      setErrorMsg("AI 영상 생성에 실패했습니다.");
    } else {
      console.log("[WaitingPage] 아직 PROCESSING 또는 null");
      setErrorMsg("AI 영상 생성 중입니다. 잠시만 기다려주세요.");
    }
  }, [currentStage, videoStatus, navigate]);

  // Next 버튼: 반장만 보임, 클릭 시 모든 참가자 booth로 이동
  const [loading, setLoading] = useState(false);
  const handleNext = async () => {
    if (!isHostMemo) return;
    if (!roomCode || !myUserId || !user || !user.nickname) {
      alert("유저 정보 또는 방 코드가 올바르지 않습니다.\n새로고침 후 다시 시도해 주세요.");
      return;
    }
    setLoading(true);
    if (!isConnected || !signalingService) {
      try {
        await joinRoom(roomCode, myUserId, user.nickname);
      } catch {
        alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
        setLoading(false);
        return;
      }
    }
    sendToAll("stage-change", { stage: "booth" });
    setLoading(false);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center bg-gray-800 text-white p-4 overflow-hidden"
      style={{
        backgroundImage: "url(/mock/car-driving-bg.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="bg-black/50 p-8 rounded-xl text-center shadow-2xl">
        <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-400" />
        <h1 className="text-3xl font-bold mb-2">
          촬영 장소로 이동 중입니다...
        </h1>
        <p className="text-lg text-zinc-300">
          동반자와 함께 즐거운 순간을 남겨보세요!
        </p>
        {/* 반장만 보이는 Next 버튼 */}
        {isHostMemo && (
          <button
            onClick={handleNext}
            disabled={loading}
            className={`mt-6 px-8 py-3 rounded-xl bg-blue-500 text-white font-bold text-xl shadow-lg hover:bg-blue-600 transition-all ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {loading ? "이동 중..." : "촬영 장소로 이동"}
          </button>
        )}
      </div>

      {/* AI Agent 채팅 UI (오른쪽 하단 고정) */}
      <div className="fixed bottom-5 right-5 w-96 h-125 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl flex flex-col text-zinc-900">
        <header className="flex items-center gap-3 p-4 border-b border-zinc-200">
          <MessageCircle className="w-6 h-6 text-blue-500" />
          <h2 className="text-lg font-bold">AI 동반자와의 채팅</h2>
        </header>

        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          <div className="flex gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-200 shrink-0"></div>
            <div className="bg-blue-100 p-3 rounded-lg max-w-xs">
              <p className="text-sm">오늘은 어떤 콘셉트로 촬영해볼까?</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <div className="bg-zinc-200 p-3 rounded-lg max-w-xs">
              <p className="text-sm">밝고 재미있는 느낌으로 찍고 싶어!</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-300 shrink-0"></div>
          </div>
        </main>

        <footer className="p-3 border-t border-zinc-200">
          <div className="relative">
            <input
              type="text"
              placeholder="메시지를 입력하세요.."
              className="w-full p-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
            />
            <button className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-blue-500">
              <Send className="w-5 h-5" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
