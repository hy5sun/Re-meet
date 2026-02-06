﻿import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Home, UserPlus, Mic, MicOff, Video, VideoOff, User, Copy, Check, Info, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import StepIndicator from "@/components/common/StepIndicator";
import IconButton from "@/components/common/IconButton";
import InviteModal from "@/components/waitingRoom/InviteModal";
import RoomFullModal from "@/components/waitingRoom/RoomFullModal";

import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { MAX_PARTICIPANTS } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useMediaStream } from "@/hooks/useMediaStream";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { getRoomInfo } from "@/api/roomService";
import { getAvatarVideoStatus } from "@/api/avatarService";
import type { AvatarVideoStatusResponse } from "@/types/avatar";

export default function PrePhotoWaitingRoom() {  
  const navigate = useNavigate();

  // Auth / Room / Session / WebRTC / Media
  const { user, isAuthenticated } = useAuthStore();
  const {
    roomInfo,
    isFull,
    myUserId: storeMyUserId,
    hasJoined,
    setHasJoined,
    resetHasJoined,
    setParticipantReady,
  } = useRoomStore();

  const { roomCode } = useSessionStore();
  const currentStage = useSessionStore((s) => s.currentStage);

  const {
    peers,
    myStream,
    isAudioEnabled,
    isVideoEnabled,
    joinRoom,
    leaveRoom,
    sendReady,
    toggleAudio,
    toggleVideo,
    myUserId: webrtcMyUserId,
  } = useWebRTCStore();

  const { startStream, stopStream } = useMediaStream();

  // UI State
  const [isInviteModalOpen, setInviteModalOpen] = useState(false);
  const [myReady, setMyReady] = useState(false);
  const [copied, setCopied] = useState(false); // 복사 피드백 상태
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  // Room Info 주기적 갱신
  useRoomInfo(roomCode, 0);

  // AI 영상 상태 관리
  const [aiVideoStatus, setAiVideoStatus] = useState<AvatarVideoStatusResponse | null>(null);
  const AI_FALLBACK_IMAGE = "/mock/poodle.jpg";
  const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId ?? null;

  // 방 코드 복사 핸들러
  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("복사 실패:", err);
    }
  };

  //AI 영상 상태 폴링 (5초 간격)
  useEffect(() => {
    if (!avatarVideoId) {
      setAiVideoStatus(null);
      return;
    }
    let cancelled = false;
    const fetchAiStatus = async () => {
      try {
        const data = await getAvatarVideoStatus(avatarVideoId);
        if (!cancelled) setAiVideoStatus(data);
      } catch (error) {
        if (!cancelled) {
          setAiVideoStatus({ status: "PROCESSING", idlePoseUrl: null, actionPoseUrl: null });
        }
      }
    };
    fetchAiStatus();
    const timer = setInterval(fetchAiStatus, 5000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [avatarVideoId]);

  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  const isHostMemo = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    if (roomInfo.hostId === myUserId) return true;
    const me = roomInfo.participants.find((p) => p.id === myUserId);
    if (me?.isHost) return true;
    if (roomInfo.participants.length === 1 && roomInfo.participants[0].id === myUserId) return true;
    return false;
  }, [roomInfo, myUserId]);

  const shouldShowRoomFullModal = isFull() && roomInfo !== null && !roomInfo.participants.some((p) => p.id === myUserId);

  // 초기화 로직
  useEffect(() => {
    if (hasJoined) return;
    if (!isAuthenticated || !user) {
      alert("로그인이 필요합니다.");
      navigate("/login", { replace: true });
      return;
    }
    if (!roomCode) {
      alert("방 정보가 없습니다.");
      navigate("/pre-photo/select-ai", { replace: true });
      return;
    }

    useRoomStore.getState().setMyUserId(user.id);
    if (!isHostMemo) useSessionStore.getState().setStage('waiting-room');

    let cancelled = false;
    const initialize = async () => {
      try {
        const roomStore = useRoomStore.getState();
        roomStore.setMyNickname(user.nickname);
        const mediaStream = await startStream();
        if (cancelled) return;
        useWebRTCStore.getState().setMyStream(mediaStream);
        await joinRoom(roomCode, user.id, user.nickname);
        setHasJoined(true);
      } catch (error) {
        if (!cancelled) alert("방 입장에 실패했습니다.");
      }
    };
    initialize();
    return () => { stopStream(); leaveRoom(); resetHasJoined(); };
  }, [isAuthenticated, user, roomCode]);

  // 스트림 연결 로직
  useEffect(() => {
    if (!myStream || !myUserId) return;
    const videoEl = videoRefs.current[myUserId];
    if (videoEl && videoEl.srcObject !== myStream) videoEl.srcObject = myStream;
  }, [myStream, myUserId]);

  useEffect(() => {
    Object.entries(peers).forEach(([peerId, peer]) => {
      const videoEl = videoRefs.current[peerId];
      if (videoEl && peer.stream && videoEl.srcObject !== peer.stream) videoEl.srcObject = peer.stream;
    });
  }, [peers]);

  useEffect(() => {
    if (currentStage === "select-bg") navigate("/pre-photo/select-bg");
  }, [currentStage, navigate]);

  const handleReadyToggle = () => {
    const newReadyState = !myReady;
    setMyReady(newReadyState);
    if (myUserId) setParticipantReady(myUserId, newReadyState);
    sendReady(newReadyState);
  };

  const handleStart = async () => {
    const allReady = roomInfo!.participants.length > 0 && roomInfo!.participants.every((p) => p.ready);
    if (!allReady) {
      alert("모든 참가자가 준비 완료해야 다음 단계로 넘어갈 수 있습니다.");
      return;
    }
    useWebRTCStore.getState().sendToAll("stage-change", { stage: "select-bg" });
  };

  if (!roomInfo) {
    return (
      <div className="h-screen w-full bg-slate-50 text-slate-400 flex items-center justify-center">
        <div className="text-xl animate-pulse">방 정보를 불러오는 중...</div>
      </div>
    );
  }

  const participants = roomInfo.participants;
  const aiIsReady = aiVideoStatus?.status === "COMPLETED";
  const aiIdleUrl = aiVideoStatus?.idlePoseUrl ?? null;

  type SlotItem = | { type: "participant"; participant: (typeof participants)[number] | null } | { type: "ai" };
  const slots: SlotItem[] = [
    ...Array.from({ length: 3 }, (_, idx) => ({ type: "participant", participant: participants[idx] || null })),
    { type: "ai" },
  ];

  return (
    <div className="min-h-screen w-full bg-[#f0f9ff] text-slate-900 flex flex-col font-sans relative overflow-hidden">
      
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />
      <motion.div
        animate={{ filter: ["blur(60px) saturate(1.0)", "blur(60px) saturate(1.4)", "blur(60px) saturate(1.0)"] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/40 mix-blend-multiply blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/40 mix-blend-multiply blur-3xl" />
      </motion.div>

      {/* --- Section 1: Header --- */}
      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <IconButton onClick={() => navigate(-1)} className="hover:bg-white/50">
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </IconButton>
        <StepIndicator type="prePhoto" steps={[]} currentStep={0} />
        <button
          type="button"
          onClick={() => navigate("/")}
          className="text-xl font-medium tracking-tighter text-slate-900/80 hover:text-sky-600 transition-colors"
        >
          Re:meet
        </button>
      </nav>

      <header className="w-full flex flex-col items-center pt-[12vh] pb-[2vh] gap-[1rem] relative z-20">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-2"
        >
          <span className="mt-2 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1"></span>
          <p className="text-slate-500 text-[0.75rem] font-light tracking-wide">
            함께 촬영할 멤버들을 확인하고 준비를 마쳐주세요.
          </p>
        </motion.div>

        <div className="flex items-center gap-[0.8rem] mt-2">
          {/* 내 정보 배지 */}
          <div className="flex items-center gap-2 px-[1.5rem] py-[0.6rem] bg-white text-slate-900 rounded-full shadow-xl shadow-sky-900/10">
            {isHostMemo && <span className="ml-1 text-sky-400 text-[0.7rem] font-black tracking-widest">HOST</span>}
            <span className="font-bold text-[0.9rem]">{user?.nickname}</span>
            <span className="text-[0.8rem] opacity-60">(나)</span>
          </div>

          {/* 초대 버튼 */}
          {isHostMemo && (
            <button 
              onClick={() => setInviteModalOpen(true)}
              className="flex items-center gap-2 px-[1.5rem] py-[0.6rem] bg-white border border-white text-slate-700 rounded-full font-bold shadow-xl shadow-sky-900/5 hover:bg-sky-50 transition-all active:scale-95"
            >
              <UserPlus size={18} className="text-sky-500" />
              <span className="text-[0.9rem]">초대하기</span>
            </button>
          )}

        {/* 방 정보 및 클릭 복사 영역 */}
        <div 
          onClick={handleCopyCode}
          className="group mt-2 flex items-center gap-3 text-slate-500 text-[0.85rem] font-medium bg-white/60 backdrop-blur-xl px-5 py-2 rounded-full border border-white cursor-pointer hover:bg-white/90 transition-all shadow-sm shadow-sky-900/5"
        >
          <div className="flex items-center gap-2">
            <span className="opacity-50">Room ID</span>
            <span className="font-bold text-slate-800 tracking-wider">{roomCode}</span>
          </div>
          <div className="ml-2 text-sky-500 transition-transform group-hover:scale-110">
            {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
          </div>
          <div className="w-[1px] h-3 bg-slate-200 mx-1" />
          <div className="flex items-center gap-2">
            <span className="opacity-50">참가자</span>
            <span className="font-bold text-slate-800">{participants.length}/{MAX_PARTICIPANTS}</span>
          </div>
        </div>

        </div>

      </header>

      

      {/* --- Section 2: Main Video Grid --- */}
      <main className="flex-1 w-full flex items-center justify-center px-[5vw] pb-[12vh] relative z-10">
        <div className="grid grid-cols-2 gap-[2rem] w-full max-w-[60rem]">
          {slots.map((slot, idx) => {
            const isAI = slot.type === "ai";
            const participant = !isAI ? slot.participant : null;
            const isMe = participant?.id === myUserId;
            const isReady = participant?.ready;

            return (
              <motion.div 
                key={isAI ? "ai-slot" : participant?.id ?? `empty-${idx}`} 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                className={`relative aspect-[7/3] rounded-[1rem] overflow-hidden shadow-2xl transition-all duration-500 border
                  ${participant || isAI 
                    ? 'bg-white/60 backdrop-blur-3xl border-white shadow-sky-900/5' 
                    : 'bg-white/30 border-dashed border-sky-200 opacity-60'}`}
              >
                {isAI ? (
                  <div className="w-full h-full flex items-center justify-center">
                    {aiIsReady && aiIdleUrl ? (
                      <video src={aiIdleUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-sky-100 border-t-sky-500 rounded-full animate-spin" />
                        <span className="font-bold text-[0.8rem] text-slate-400 tracking-widest uppercase">AI Avatar Loading</span>
                      </div>
                    )}
                    <div className="absolute bottom-5 left-8 bg-sky-500 text-white px-4 py-1.5 rounded-full text-[0.7rem] font-black tracking-widest shadow-lg uppercase">나의 동반자</div>
                  </div>
                ) : participant ? (
                  <>
                    <video 
                      ref={(el) => { if (participant.id) videoRefs.current[participant.id] = el; }} 
                      autoPlay playsInline muted={isMe} 
                      className="w-full h-full object-cover" 
                      style={{ transform: "scaleX(-1)" }} 
                    />
                    <div className="absolute bottom-5 left-8 bg-white/80 backdrop-blur-md px-4 py-1.5 rounded-full text-[0.85rem] font-bold text-slate-800 shadow-sm border border-white">
                      {participant.nickname} {isMe && <span className="text-sky-500 ml-1">나</span>}
                    </div>
                    
                    {/* Ready Overlay */}
                    {isReady && (
                      <div className="absolute inset-0 bg-sky-500/10 backdrop-blur-[2px] flex items-center justify-center">
                        <motion.div 
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="bg-sky-500 text-white font-black text-[1.8rem] tracking-tighter italic px-8 py-2 rounded-2xl shadow-2xl shadow-sky-500/30 border-4 border-white animate-pulse"
                        >
                          READY
                        </motion.div>
                      </div>
                    )}
                    
                    {isMe && (
                      <div className="absolute top-5 right-8 flex gap-2">
                        <button onClick={toggleAudio} className={`p-3 rounded-full shadow-lg transition-all active:scale-90 ${isAudioEnabled ? "bg-white/90 text-slate-600 hover:bg-white" : "bg-rose-500 text-white"}`}>
                          {isAudioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                        </button>
                        <button onClick={toggleVideo} className={`p-3 rounded-full shadow-lg transition-all active:scale-90 ${isVideoEnabled ? "bg-white/90 text-slate-600 hover:bg-white" : "bg-rose-500 text-white"}`}>
                          {isVideoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-sky-200 gap-3">
                    <User size={36} strokeWidth={1.5} className="opacity-30" />
                    <span className="font-bold text-[0.7rem] opacity-40 tracking-[0.25em] uppercase">Empty Slot</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* --- Section 3: Footer --- */}
      <footer className="fixed bottom-0 left-0 w-full h-[12vh] px-[5vw] flex items-center justify-center z-[30]">
        <div className="w-full max-w-[75rem] flex items-center justify-between relative">
          
          {/* 중앙 배치된 준비 버튼 */}
          <div className="absolute left-1/2 -translate-x-1/2">
            <motion.button
              whileHover={!myReady ? { scale: 1.02, y: -2 } : {}}
              whileTap={{ scale: 0.98 }}
              onClick={handleReadyToggle}
              className={`px-[6rem] py-4 rounded-2xl font-black text-[0.9rem] tracking-[0.15em] shadow-2xl transition-all duration-300 uppercase
                ${myReady 
                  ? "bg-white text-sky-500 border-2 border-sky-500 shadow-sky-200" 
                  : "bg-sky-500 text-white shadow-sky-200 hover:bg-sky-600"}`}
            >
              {myReady ? "준비완료 ✅" : "준비하기"}
            </motion.button>
          </div>

          {/* 우측 하단: 다음 단계 버튼 */}
          <div className="ml-auto">
            {isHostMemo && (
              <button
                className={`px-[2.5rem] py-4 rounded-2xl text-[0.9rem] font-black tracking-widest transition-all duration-300 shadow-xl uppercase
                  ${participants.every((p) => p.ready) 
                    ? "bg-sky-500 text-white hover:bg-slate-800 active:scale-95" 
                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"}`}
                onClick={handleStart}
                disabled={!participants.every((p) => p.ready)}
              >
                다음 단계로 넘어가기
              </button>
            )}
          </div>
        </div>
      </footer>

      <InviteModal isOpen={isInviteModalOpen} onClose={() => setInviteModalOpen(false)} />
      {shouldShowRoomFullModal && <RoomFullModal onGoHome={() => navigate("/")} />}
    </div>
  );
}