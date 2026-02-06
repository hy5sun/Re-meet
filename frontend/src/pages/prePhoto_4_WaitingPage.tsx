import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { createChatSession, sendChatMessage } from "@/api/chatService";
import { getRoomInfo } from "@/api/roomService";
import { getAvatarVideoStatus } from "@/api/avatarService";
import { prefetchAvatarVoice, scheduleAvatarVoice } from "@/utils/voice";
import type { AvatarVideoStatusResponse } from "@/types/avatar";
import type { ChatRole, ChatSession } from "@/types/chat";

type ChatBubble = {
  id: string;
  role: ChatRole;
  content: string;
  sentAt?: string;
};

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
  const selectedAvatarId = useSessionStore((s) => s.selectedAvatarId);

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

  // AI 영상 상태
  const [videoStatus, setVideoStatus] =
    useState<AvatarVideoStatusResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Chat 상태
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatBubble[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const hasStartedRef = useRef(false);
  const gettingReadyPlayedRef = useRef(false);

  // Stage 변경 감지용 ref (페이지 진입 후 변경되었을 때만 이동)
  const initialStageRef = useRef<string | null>(null);
  const stageChangedRef = useRef(false);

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

  // AI 영상 상태 조회 (5초 간격) - 호스트만
  useEffect(() => {
    if (!isHostMemo) return;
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
  }, [roomInfo?.avatarVideoId, roomInfo?.videoId, isHostMemo]);

  // Chat reset on avatar change
  useEffect(() => {
    if (!selectedAvatarId) return;
    setChatSession(null);
    setChatMessages([]);
    setChatInput("");
    setChatError(null);
    hasStartedRef.current = false;
  }, [selectedAvatarId]);

  // Chat session create
  useEffect(() => {
    if (!selectedAvatarId || chatSession) return;
    let cancelled = false;

    const createSession = async () => {
      try {
        const session = await createChatSession(selectedAvatarId);
        if (!cancelled) {
          setChatSession(session);
          setChatError(null);
        }
      } catch (error: any) {
        if (!cancelled) {
          const message =
            error?.response?.data?.message ||
            error?.message ||
            "채팅 세션 생성에 실패했습니다.";
          setChatError(message);
        }
      }
    };

    createSession();

    return () => {
      cancelled = true;
    };
  }, [selectedAvatarId, chatSession]);

  // Prefetch getting-ready voice while waiting page is open
  useEffect(() => {
    if (!selectedAvatarId) return;
    return prefetchAvatarVoice(selectedAvatarId, "GETTING_READY", {
      retryIntervalMs: 2000,
      maxWaitMs: 40000,
    });
  }, [selectedAvatarId]);

  const playGettingReady = useCallback(() => {
    if (!selectedAvatarId || gettingReadyPlayedRef.current) return;
    gettingReadyPlayedRef.current = true;
    scheduleAvatarVoice(selectedAvatarId, "GETTING_READY", {
      delayMs: 0,
      retryIntervalMs: 2000,
      maxWaitMs: 40000,
    });
  }, [selectedAvatarId]);

  // Chat START message
  useEffect(() => {
    if (!chatSession || hasStartedRef.current) return;
    hasStartedRef.current = true;
    let cancelled = false;

    const startChat = async () => {
      setIsChatLoading(true);
      try {
        const message = await sendChatMessage(
          chatSession.sessionId,
          "START",
          null,
        );
        if (!cancelled) {
          setChatMessages([
            {
              id: message.messageId,
              role: message.role,
              content: message.content,
              sentAt: message.sentAt,
            },
          ]);
          setChatError(null);
        }
      } catch (error: any) {
        if (!cancelled) {
          const message =
            error?.response?.data?.message ||
            error?.message ||
            "AI와의 대화를 시작하지 못했습니다.";
          setChatError(message);
        }
      } finally {
        if (!cancelled) setIsChatLoading(false);
      }
    };

    startChat();

    return () => {
      cancelled = true;
    };
  }, [chatSession]);

  // Chat auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages.length, isChatLoading]);

  // 초기 stage 저장 (첫 렌더링 시)
  useEffect(() => {
    if (initialStageRef.current === null) {
      initialStageRef.current = currentStage;
      console.log("[WaitingPage] 초기 stage 저장:", currentStage);
    }
  }, []);

  // stage 변경 감지 (페이지 진입 후 변경되었을 때만 true)
  useEffect(() => {
    if (initialStageRef.current !== null && currentStage !== initialStageRef.current) {
      stageChangedRef.current = true;
      console.log("[WaitingPage] stage 변경 감지:", initialStageRef.current, "->", currentStage);
    }
  }, [currentStage]);

  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!roomCode || !myUserId || !user || !user.nickname) return;
    if (!isConnected) {
      joinRoom(roomCode, myUserId, user.nickname).catch(() => {
        alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
      });
    }
  }, [roomCode, myUserId, user, isConnected, joinRoom]);

  // 초기화: 내 정보 store에 반영
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);

  // 스테이지 변경 감지: booth로 이동 (status 관계없이 booth면 무조건 이동)
  useEffect(() => {
    console.log("[WaitingPage] currentStage:", currentStage);
    console.log("[WaitingPage] videoStatus:", videoStatus);
    console.log("[WaitingPage] stageChanged:", stageChangedRef.current);

    if (currentStage !== "booth" && currentStage !== "waiting-booth") return;

    // 호스트가 아닌 경우: stage가 실제로 변경되었을 때만 이동
    if (!isHostMemo) {
      if (!stageChangedRef.current) {
        console.log("[WaitingPage] 게스트: stage가 아직 변경되지 않음 - 이동 대기");
        return;
      }
      console.log("[WaitingPage] 게스트: stage 변경 감지됨 - /booth로 이동");
      playGettingReady();
      navigate("/booth");
      return;
    }

    // 호스트인 경우: 비디오 상태 확인 후 이동
    // 테스트 모드면 비디오 체크 우회
    const skipVideoCheck = import.meta.env.VITE_SKIP_VIDEO_CHECK === "true";

    if (skipVideoCheck) {
      console.log("[WaitingPage] 테스트 모드 - 비디오 상태 체크 우회");
      return;
    }

    if (videoStatus?.status === "COMPLETED") {
      console.log("[WaitingPage] COMPLETED - /booth로 이동");
      navigate("/booth");
      return;
    }

    if (currentStage === "waiting-booth") {
      if (videoStatus?.status === "FAILED") {
        console.log("[WaitingPage] FAILED");
        setErrorMsg("AI 영상 생성에 실패했습니다.");
      } else {
        console.log("[WaitingPage] 아직 PROCESSING 또는 null");
        setErrorMsg("AI 영상 생성 중입니다. 잠시만 기다려주세요.");
      }
    }
  }, [currentStage, videoStatus, navigate, isHostMemo, playGettingReady]);

  // Next 버튼: 반장만 보임, 클릭 시 모든 참가자 booth로 이동
  const [loading, setLoading] = useState(false);
  // 테스트 모드: VITE_SKIP_VIDEO_CHECK=true 설정 시 영상 체크 우회
  const isTestMode = import.meta.env.VITE_SKIP_VIDEO_CHECK === "true";
  const isVideoReady = isTestMode || videoStatus?.status === "COMPLETED";
  const canUseChat = Boolean(selectedAvatarId);
  const isChatReady = Boolean(chatSession);
  const canSendChat =
    isChatReady && !isChatLoading && chatInput.trim().length > 0;

  const handleNext = async () => {
    if (!isHostMemo) return;
    if (!isVideoReady) {
      setErrorMsg("AI 영상 생성 중입니다. 완료 후 이동할 수 있습니다.");
      return;
    }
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
    playGettingReady();
    sendToAll("stage-change", { stage: "booth" });
    setLoading(false);
    // 호스트도 이동
    navigate("/booth");
  };

  const handleChatSend = async () => {
    const content = chatInput.trim();
    if (!content) {
      setChatError("대화 내용은 비어있을 수 없습니다.");
      return;
    }
    if (!chatSession) {
      setChatError("채팅 세션이 아직 준비되지 않았습니다.");
      return;
    }

    setChatInput("");
    setChatError(null);

    const localId = `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setChatMessages((prev) => [
      ...prev,
      { id: localId, role: "USER", content },
    ]);

    setIsChatLoading(true);
    try {
      const reply = await sendChatMessage(chatSession.sessionId, "TALK", content);
      setChatMessages((prev) => [
        ...prev,
        {
          id: reply.messageId,
          role: reply.role,
          content: reply.content,
          sentAt: reply.sentAt,
        },
      ]);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "메시지 전송에 실패했습니다.";
      setChatError(message);
    } finally {
      setIsChatLoading(false);
    }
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
        {/* 반장만 보이는 Next 버튼: FAILED/PROCESSING 상태에서도 활성화 */}
        {isHostMemo && (
          <button
            onClick={handleNext}
            disabled={loading || !isVideoReady}
            className={`mt-6 px-8 py-3 rounded-xl bg-blue-500 text-white font-bold text-xl shadow-lg hover:bg-blue-600 transition-all ${
              loading || !isVideoReady ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {loading
              ? "이동 중..."
              : isVideoReady
              ? "촬영 장소로 이동"
              : "AI 영상 준비 중..."}
          </button>
        )}
        {errorMsg && (
          <p
            className={`mt-3 text-sm ${
              errorMsg.includes("실패") ? "text-red-300" : "text-zinc-300"
            }`}
          >
            {errorMsg}
          </p>
        )}
      </div>

      {/* AI Agent 채팅 UI (오른쪽 하단 고정) */}
      <div className="fixed bottom-5 right-5 w-96 h-125 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl flex flex-col text-zinc-900">
        <header className="flex items-center gap-3 p-4 border-b border-zinc-200">
          <MessageCircle className="w-6 h-6 text-blue-500" />
          <h2 className="text-lg font-bold">AI 동반자와의 채팅</h2>
        </header>

        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          {!canUseChat && (
            <div className="text-xs text-zinc-500">
              호스트의 AI 동반자 정보를 기다리는 중입니다...
            </div>
          )}
          {canUseChat && !isChatReady && !chatError && (
            <div className="text-xs text-zinc-500">
              채팅 세션을 준비 중입니다...
            </div>
          )}
          {chatMessages.length === 0 && isChatReady && !isChatLoading && (
            <div className="text-xs text-zinc-500">
              AI 동반자에게 말을 걸어보세요.
            </div>
          )}
          {chatMessages.map((message) =>
            message.role === "ASSISTANT" ? (
              <div key={message.id} className="flex gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-200 shrink-0"></div>
                <div className="bg-blue-100 p-3 rounded-lg max-w-xs">
                  <p className="text-sm whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex justify-end gap-2">
                <div className="bg-zinc-200 p-3 rounded-lg max-w-xs">
                  <p className="text-sm whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-full bg-zinc-300 shrink-0"></div>
              </div>
            ),
          )}
          {isChatLoading && (
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-200 shrink-0"></div>
              <div className="bg-blue-100 p-3 rounded-lg max-w-xs flex items-center gap-2 text-sm text-zinc-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                응답 생성 중...
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </main>

        <footer className="p-3 border-t border-zinc-200">
          <div className="relative">
            <input
              type="text"
              placeholder="메시지를 입력하세요.."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (canSendChat) handleChatSend();
                }
              }}
              disabled={!isChatReady || isChatLoading}
              className="w-full p-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-400 outline-none disabled:bg-zinc-100 disabled:text-zinc-400"
            />
            <button
              onClick={handleChatSend}
              disabled={!canSendChat}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isChatLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          {chatError && <p className="mt-2 text-xs text-red-500">{chatError}</p>}
        </footer>
      </div>
    </div>
  );
}
