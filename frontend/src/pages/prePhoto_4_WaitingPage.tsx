import { getRoomSession } from "@/api/sessionService";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Send, Loader2, Sparkles, User as UserIcon } from "lucide-react";
import { motion } from "framer-motion";
import PeerAudio from "@/components/common/PeerAudio";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { createChatSession, sendChatMessage } from "@/api/chatService";
import { getAvatarVideoStatus, getAvatarDetail } from "@/api/avatarService";
import { prefetchAvatarVoice, scheduleAvatarVoice } from "@/utils/voice";
import type { AvatarVideoStatusResponse } from "@/types/avatar";
import type { ChatRole, ChatSession } from "@/types/chat";
import StepIndicator from "@/components/common/StepIndicator";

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
    myUserId: storeMyUserId,
    setMyUserId,
    setMyNickname,
  } = useRoomStore();
  
  // Session
  const { roomCode, currentStage } = useSessionStore();
  const selectedAvatarId = useSessionStore((s) => s.selectedAvatarId);

  // Mate name
  const [avatarName, setAvatarName] = useState<string>("메이트");

  // 1. 메이트 정보 가져오기 로직 추가
  useEffect(() => {
    const effectiveAvatarId = selectedAvatarId || (roomInfo as any)?.avatarId;
    
    if (!effectiveAvatarId) return;
    
    const fetchAvatarInfo = async () => {
      try {
        const data = await getAvatarDetail(effectiveAvatarId);
        if (data && data.name) {
          setAvatarName(data.name);
        }
      } catch (error) {
        console.error("메이트 정보를 가져오는데 실패했습니다.", error);
      }
    };

    fetchAvatarInfo();
  }, [selectedAvatarId, roomInfo]);

  // 2. 한글 조사(와/과) 처리 함수
  const getJosa = (name: string) => {
    const lastChar = name.charCodeAt(name.length - 1);
    if (lastChar < 0xAC00 || lastChar > 0xD7A3) return "와";
    return (lastChar - 0xAC00) % 28 > 0 ? "과" : "와";
  };

  const headerTitle = `${avatarName}${getJosa(avatarName)} 대화하기`;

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

  // 입력창 포커스 유지를 위한 Ref 추가
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  // Stage 변경 감지용 ref (페이지 진입 후 변경되었을 때만 이동)
  const initialStageRef = useRef<string | null>(null);
  const stageChangedRef = useRef(false);

  // Room Info (초기 1회 조회, WebSocket 의존)
  useRoomInfo(roomCode, 0);

  // AI 영상 상태 조회 (5초 간격) - 호스트만
  useEffect(() => {
    if (!isHostMemo) return;
    const videoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId ?? null;

    if (!videoId) return;

    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const data = await getAvatarVideoStatus(videoId);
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

  const isChatReady = Boolean(chatSession);
  // 로딩이 끝났을 때 다시 포커스 잡아주는 효과
  useEffect(() => {
    if (!isChatLoading && isChatReady) {
      chatInputRef.current?.focus();
    }
  }, [isChatLoading, isChatReady]);

  // 초기 stage 저장 (첫 렌더링 시)
  useEffect(() => {
    if (initialStageRef.current === null) {
      initialStageRef.current = currentStage;
    }
  }, []);

  // stage 변경 감지 (페이지 진입 후 변경되었을 때만 true)
  useEffect(() => {
    if (initialStageRef.current !== null && currentStage !== initialStageRef.current) {
      stageChangedRef.current = true;
    }
  }, [currentStage]);

  // Robust signaling reconnection: 진입 시 연결 안 되어 있으면 자동 재입장
  useEffect(() => {
    if (!roomCode || !myUserId || !user?.nickname) return;

    joinRoom(roomCode, myUserId, user.nickname).catch(() => {
      alert("시그널링 서버 연결에 실패했습니다.\n새로고침 후 다시 시도해 주세요.");
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- joinRoom은 store 함수로 매번 새 참조, 포함 시 무한 재실행
  }, [roomCode, myUserId, user?.id, user?.nickname]);

  // 초기화: 내 정보 store에 반영
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!myUserId) return;
    setMyUserId(myUserId);
    setMyNickname(user.nickname);
  }, [isAuthenticated, user, myUserId, setMyUserId, setMyNickname]);

  // 스테이지 변경 감지: 게스트만 자동 이동 (호스트는 버튼으로만 이동)
  useEffect(() => {
    if (currentStage !== "booth" && currentStage !== "waiting-booth") return;

    // 게스트: 호스트가 "booth" stage를 보내면 자동 이동
    if (!isHostMemo) {
      if (currentStage !== "booth") return;
      if (!stageChangedRef.current) return;
      playGettingReady();
      navigate("/booth");
      return;
    }

    // 호스트: FAILED 상태일 때만 에러 메시지 표시
    if (currentStage === "waiting-booth" && videoStatus?.status === "FAILED") {
      setErrorMsg("AI 영상 생성에 실패했습니다.");
    }
  }, [currentStage, videoStatus, navigate, isHostMemo, playGettingReady]);

  // Next 버튼: 반장만 보임, 클릭 시 모든 참가자 booth로 이동
  const [loading, setLoading] = useState(false);
  // 테스트 모드: VITE_SKIP_VIDEO_CHECK=true 설정 시 영상 체크 우회
  const isTestMode = import.meta.env.VITE_SKIP_VIDEO_CHECK === "true";
  const isVideoReady = isTestMode || videoStatus?.status === "COMPLETED";
  const canUseChat = Boolean(selectedAvatarId);
  const canSendChat =
    isChatReady && !isChatLoading && chatInput.trim().length > 0;

  const handleNext = async () => {
    if (!isHostMemo || loading) return;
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
    // --- [NEW] stage 전환 전 session 동기화 ---
    const session = await getRoomSession(roomCode);
    if (session) {
      const prevRoomInfo = useRoomStore.getState().roomInfo;
      if (prevRoomInfo) {
        // 병합: id, isHost는 무조건 덮어쓰기, 나머지는 RoomStore에 있는 필드만 session 값으로 덮어쓰기
        const mergedParticipants = prevRoomInfo.participants.map(p => {
          const match = session.participants?.find(sp => sp.nickname === p.nickname || sp.userId === p.id);
          if (match) {
            // id, isHost는 반드시 덮어쓰기
            const merged = {
              ...p,
              id: match.userId,
              isHost: match.host,
            };
            // RoomStore participant에 있는 필드만 session 값으로 덮어쓰기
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

    chatInputRef.current?.focus();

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
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-hidden font-sans">
      <PeerAudio />
      
      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <StepIndicator type="prePhoto" steps={[]} currentStep={3} />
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

      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.015] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <motion.div animate={{ x: [-20, 20, -20], y: [-10, 10, -10] }} transition={{ duration: 8, repeat: Infinity }} className="absolute top-[-5%] right-[10%] w-[35rem] h-[35rem] rounded-full bg-sky-200/40 blur-[80px]" />
        <motion.div animate={{ x: [20, -20, 20], y: [10, -10, 10] }} transition={{ duration: 10, repeat: Infinity }} className="absolute bottom-[-10%] left-[-5%] w-[45rem] h-[45rem] rounded-full bg-blue-100/50 blur-[100px]" />
      </div>

      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6">
        <div className="bg-white/40 backdrop-blur-2xl p-10 md:p-14 rounded-[2rem] border border-white/60 shadow-xl shadow-sky-100/20 text-center max-w-lg w-full">
          <div className="flex justify-center mb-6">
             <div className="relative">
                <div className="absolute inset-0 bg-blue-400/20 blur-xl rounded-full animate-pulse" />
                <Loader2 className="relative w-14 h-14 animate-spin text-sky-500" strokeWidth={1.5} />
             </div>
          </div>
          <h1 className="text-3xl font-light text-slate-800 mb-4 tracking-tight">촬영 장소로 이동 중</h1>
          <p className="text-lg text-slate-500 font-medium leading-relaxed mb-8">메이트와 함께 즐거운 순간을<br/>남길 준비를 하고 있습니다.</p>
          {isHostMemo && (
            <button
              onClick={handleNext}
              disabled={loading || !isVideoReady}
              className={`w-full py-4 rounded-2xl text-lg font-bold tracking-wider transition-all shadow-lg 
                ${loading || !isVideoReady ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-sky-500 text-white hover:bg-sky-600 hover:scale-105"}`}
            >
              {loading ? "이동 중..." : isVideoReady ? "촬영 장소로 이동하기" : "AI 영상 준비 중..."}
            </button>
          )}
          {errorMsg && <div className="mt-4 px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-500">{errorMsg}</div>}
        </div>
      </main>

      {/* AI 채팅 UI */}
      <div className="fixed bottom-6 right-6 w-96 h-[32rem] max-h-[80vh] bg-white/60 backdrop-blur-xl border border-white/60 rounded-[1rem] shadow-2xl shadow-sky-900/10 flex flex-col overflow-hidden z-50">
        <header className="flex items-center gap-3 px-6 py-5 border-b border-white/50 bg-white/30">
          <div className="p-2 bg-sky-100/50 rounded-full"><MessageCircle className="w-5 h-5 text-sky-600" /></div>
          <div>
            <span className="block text-[10px] font-bold text-sky-500 uppercase tracking-widest">Re:meet</span>
            <h2 className="text-base font-semibold text-slate-800">{headerTitle}</h2>
          </div>
        </header>

        <div className="flex-1 p-5 space-y-4 overflow-y-auto custom-scrollbar bg-white/20">
          {!canUseChat || (!isChatReady && !chatError) ? (
             <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2 opacity-60">
                <Loader2 className="w-6 h-6 animate-spin" /><p className="text-xs font-medium">연결 중...</p>
            </div>
          ) : chatMessages.length === 0 && !isChatLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3 opacity-70">
                <Sparkles className="w-8 h-8 text-sky-300" /><p className="text-sm font-light">메이트에게 인사를 건네보세요.</p>
            </div>
          ) : chatMessages.map((message) => (
              <div key={message.id} className={`flex gap-3 ${message.role === "ASSISTANT" ? 'justify-start' : 'justify-end'}`}>
                {message.role === "ASSISTANT" && (
                    <div className="w-8 h-8 rounded-full bg-white border border-white/80 shadow-sm flex items-center justify-center shrink-0 mt-1"><UserIcon size={14} className="text-sky-500" /></div>
                )}
                <div className={`${message.role === "ASSISTANT" ? 'bg-white/80 border-white/60 text-slate-700' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white'} px-4 py-3 rounded-[1.2rem] ${message.role === "ASSISTANT" ? 'rounded-tl-none' : 'rounded-tr-none'} shadow-sm max-w-[80%]`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">{message.content}</p>
                </div>
              </div>
          ))}
          {isChatLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-white border border-white/80 shadow-sm flex items-center justify-center shrink-0"><Loader2 size={14} className="text-sky-500 animate-spin" /></div>
              <div className="bg-white/50 px-4 py-3 rounded-[1.2rem] rounded-tl-none border border-white/40 flex items-center gap-2"><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-0"/><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"/><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"/></div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* 입력 칸 하단 대비 강화 (bg-white/60) 및 입력창 불투명화 (bg-white) */}
        <footer className="p-4 bg-white/60 border-t border-white/50 backdrop-blur-md">
          <div className="relative flex items-center">
            <input
              ref={chatInputRef}
              type="text"
              placeholder="메시지 입력..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (canSendChat) handleChatSend();
                }
              }}
              disabled={!isChatReady || isChatLoading}
              className="w-full pl-5 pr-12 py-3.5 bg-white border border-white/80 rounded-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200 shadow-inner transition-all"
            />
            <button
              onClick={handleChatSend}
              disabled={!canSendChat}
              className={`absolute right-1.5 top-1.5 p-2 rounded-full transition-all duration-300 flex items-center justify-center
                ${!canSendChat ? "bg-transparent text-slate-300 cursor-not-allowed" : "bg-sky-500 text-white shadow-md hover:bg-sky-600 hover:scale-105"}`}
            >
              {isChatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 ml-0.5" />}
            </button>
          </div>
          {chatError && <p className="mt-2 text-[10px] text-red-500 text-center font-medium bg-red-50 py-1 rounded-lg">{chatError}</p>}
        </footer>
      </div>
    </div>
  );
}