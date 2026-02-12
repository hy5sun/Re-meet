﻿﻿﻿// src/pages/prePhoto_2_WaitingRoom.tsx
import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, Video, VideoOff, User, Copy, Check, ChevronLeft } from "lucide-react";
import { motion } from "framer-motion";
import StepIndicator from "@/components/common/StepIndicator";
import IconButton from "@/components/common/IconButton";
import InviteModal from "@/components/waitingRoom/InviteModal";
import RoomFullModal from "@/components/waitingRoom/RoomFullModal";

import { useAuthStore } from "@/stores/useAuthStore";
import { useRoomStore } from "@/stores/useRoomStore";
import { MAX_PARTICIPANTS } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { usePrePhotoStore } from "@/stores/prePhotoStore";
import { useMediaStream } from "@/hooks/useMediaStream";
import { useRoomInfo } from "@/hooks/useRoomInfo";
import { getRoomInfo } from "@/api/roomService";
import { getAvatarVideoStatus } from "@/api/avatarService";
import { scheduleAvatarVoice } from "@/utils/voice";
import type { AvatarVideoStatusResponse } from "@/types/avatar";
import { getRoomSession } from "@/api/sessionService";

export default function PrePhotoWaitingRoom() {
  const navigate = useNavigate();

  // Auth
  const { user, isAuthenticated } = useAuthStore();

  // Room
  const {
    roomInfo,
    isFull,
    myUserId: storeMyUserId,
    hasJoined,
    setHasJoined,
    resetHasJoined,
    setParticipantReady,
  } = useRoomStore();

  // Session
  const { roomCode } = useSessionStore();
  const currentStage = useSessionStore((s) => s.currentStage);
  const selectedAvatarId = useSessionStore((s) => s.selectedAvatarId);

  // PrePhoto (아바타 이름)
  const selectedAI = usePrePhotoStore((s) => s.selectedAI);

  // WebRTC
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

  // Media
  const { startStream, stopStream } = useMediaStream();

  // Room Info (주기적 갱신 안 함 - WebSocket 이벤트 의존)
  useRoomInfo(roomCode, 0);

  // UI State
  const [isInviteModalOpen, setInviteModalOpen] = useState(false);
  const [myReady, setMyReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const greetingEntryAtRef = useRef<number>(Date.now());
  const greetingScheduledRef = useRef(false);

  // AI 영상 상태 (5초 폴링)
  const [aiVideoStatus, setAiVideoStatus] =
    useState<AvatarVideoStatusResponse | null>(null);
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

  // AI 영상 상태 폴링 (5초 간격)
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
        // API 실패 시에는 진행 중으로 간주
        if (!cancelled) {
          setAiVideoStatus({
            status: "PROCESSING",
            idlePoseUrl: null,
            actionPoseUrl: null,
          });
        }
      }
    };
    fetchAiStatus();
    const timer = setInterval(fetchAiStatus, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [avatarVideoId]);

  // Greeting voice: play ~5s after entering waiting room
  useEffect(() => {
    if (!selectedAvatarId || greetingScheduledRef.current) return;
    greetingScheduledRef.current = true;

    const elapsed = Date.now() - greetingEntryAtRef.current;
    const delayMs = Math.max(0, 5000 - elapsed);

    const cancel = scheduleAvatarVoice(selectedAvatarId, "GREETING", {
      delayMs,
      retryIntervalMs: 2000,
      maxWaitMs: 40000,
    });

    return cancel;
  }, [selectedAvatarId]);

  // myUserId 우선순위
  const myUserId = storeMyUserId || webrtcMyUserId || user?.id || null;

  // isHost를 useMemo로 캐싱
  const isHostMemo = useMemo(() => {
    if (!roomInfo || !myUserId) return false;
    if (roomInfo.hostId === myUserId) return true;
    const me = roomInfo.participants.find((p) => p.id === myUserId);
    if (me?.isHost) return true;
    if (
      roomInfo.participants.length === 1 &&
      roomInfo.participants[0].id === myUserId
    )
      return true;
    return false;
  }, [roomInfo, myUserId]);

  // Computed values
  const shouldShowRoomFullModal =
    isFull() &&
    roomInfo !== null &&
    !roomInfo.participants.some((p) => p.id === myUserId);

  //초기화
  useEffect(() => {
    if (hasJoined) {
      return;
    }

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

    // 내 userId를 store에 먼저 세팅
    useRoomStore.getState().setMyUserId(user.id);

    // 참가자라면 currentStage를 'waiting-room'으로 초기화
    if (!isHostMemo) {
      useSessionStore.getState().setStage('waiting-room');
    }

    let cancelled = false;

    const initialize = async () => {
      try {
        // ✅ 1. RoomStore 설정
        const roomStore = useRoomStore.getState();
        roomStore.setMyNickname(user.nickname);

        // ✅ 2. 미디어 스트림 (비디오/오디오 개별 획득 후 합성)
        //    video+audio를 한번에 요청하면 audio 거부 시 전체 실패 → 브라우저에 카메라 거부로 표시되는 문제 방지
        let mediaStream: MediaStream | null = null;

        // 기존 스트림이 active하면 재사용 (권한 깜빡임 방지)
        const existingStream = useWebRTCStore.getState().myStream;
        if (existingStream && existingStream.active && existingStream.getVideoTracks().some(t => t.readyState === 'live')) {
          console.log("[WaitingRoom] 기존 활성 스트림 재사용");
          mediaStream = existingStream;
        } else {
          const videoStream = await startStream({ video: true, audio: false });
          if (videoStream) {
            mediaStream = videoStream;
            // 오디오를 별도로 획득 시도
            try {
              const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
              audioStream.getAudioTracks().forEach((track) => {
                mediaStream!.addTrack(track);
              });
            } catch {
              console.warn("[WaitingRoom] 오디오 권한 거부, 비디오만으로 진행");
              useWebRTCStore.setState({ isAudioEnabled: false });
            }
          }
        }
        if (cancelled) return;

        // ✅ 3. WebRTC Store
        if (mediaStream) {
          useWebRTCStore.getState().setMyStream(mediaStream);

          // 오디오 트랙 ended 감지 → 비디오 전용 스트림으로 재생성
          mediaStream.getAudioTracks().forEach((track) => {
            track.addEventListener("ended", async () => {
              console.warn("[WaitingRoom] 오디오 트랙 ended, 비디오 전용 스트림 재생성");
              try {
                const videoOnlyStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                useWebRTCStore.getState().setMyStream(videoOnlyStream);
                useWebRTCStore.setState({ isAudioEnabled: false });
              } catch (err) {
                console.error("[WaitingRoom] 비디오 전용 스트림 재생성 실패:", err);
              }
            });
          });
        } else {
          console.warn("[WaitingRoom] 미디어 스트림 없이 방 입장 진행");
          // 스트림 없으면 비디오/오디오 비활성 상태로 설정
          useWebRTCStore.setState({ isVideoEnabled: false, isAudioEnabled: false });
          // 스트림 없어도 connected 표시 (연결중... 오버레이 방지)
          useRoomStore.getState().updateParticipant(user.id, { connected: true, videoEnabled: false, audioEnabled: false });
        }

        // ✅ 4. WebSocket 방 입장
        await joinRoom(roomCode, user.id, user.nickname);
        if (cancelled) return;

        // ✅ 5. RoomInfo가 없으면 REST로 강제 fetch (참가자 코드입장 케이스)
        const afterJoinRoomInfo = useRoomStore.getState().roomInfo;
        if (!afterJoinRoomInfo) {
          try {
            let info = await getRoomInfo(roomCode);
            // 게스트가 입장할 때는 무조건 대기실로 상태를 맞춘다
            if (info.status !== 'WAITING') {
              info = { ...info, status: 'WAITING' };
            }
            useRoomStore.getState().setRoomInfo(info);
          } catch (e) {
            // ...existing code...
          }
        }

        setHasJoined(true);
      } catch (error) {
        if (cancelled) return;
        console.error("[WaitingRoom] initialize 에러:", error);
        // joinRoom 내부에서 이미 alert을 띄우므로 중복 alert 방지
      }
    };

    initialize();

    return () => {
      cancelled = true;
      // stopStream()을 cleanup에서 제거 — 스트림 중단은 leaveRoom에서 처리
      // cleanup에서 스트림을 중단하면 재마운트 시 getUserMedia 재호출로 권한 깜빡임 발생
      // leaveRoom은 방을 완전히 떠날 때만 호출 (예: 홈 이동, 로그아웃, 방 코드 변경 등)
      // 단순 스테이지 이동(배경선택 등)에서는 leaveRoom 호출하지 않음
      resetHasJoined();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, roomCode]);

  /**
   * 내 스트림 연결
   */
  useEffect(() => {
    if (!myStream || !myUserId) return;
    const videoEl = videoRefs.current[myUserId];
    if (videoEl && videoEl.srcObject !== myStream) {
      videoEl.srcObject = myStream;
    }
    // 내 participant의 connected를 true로 업데이트
    const roomStore = useRoomStore.getState();
    const myParticipant = roomStore.roomInfo?.participants.find(p => p.id === myUserId);
    if (myParticipant && !myParticipant.connected) {
      roomStore.updateParticipant(myUserId, { connected: true });
    }
  }, [myStream, myUserId, roomInfo?.participants?.length]);

  /**
   * Peer 스트림 연결
   */
  useEffect(() => {
    Object.entries(peers).forEach(([peerId, peer]) => {
      const videoEl = videoRefs.current[peerId];
      if (videoEl && peer.stream && videoEl.srcObject !== peer.stream) {
        videoEl.srcObject = peer.stream;
      }
    });
  }, [peers]);

  /**
   * 단계 변경 감지
   */
  useEffect(() => {
    if (currentStage === "select-bg") {
      navigate("/pre-photo/select-bg");
    }
  }, [currentStage, navigate]);

  /**
   * Ready 토글 핸들러
   */
  const handleReadyToggle = () => {
    const newReadyState = !myReady;

    // 1. 로컬 UI 상태 즉시 반영
    setMyReady(newReadyState);

    // 2. RoomStore 내 상태 즉시 반영 (화면 표시용)
    if (myUserId) {
      setParticipantReady(myUserId, newReadyState);
    }

    // 3. 서버로 전송 (다른 참가자들에게 알림)
    sendReady(newReadyState);
  };

  /**
   * 게임 시작 (방장 전용, 모든 참가자 ready 시에만)
   */
  // --- [NEW] stage 전환 전 session 동기화 ---
  
  const handleStart = async () => {
    if (!isHostMemo || isStarting) return;

    const allReady = roomInfo!.participants.length > 0 && roomInfo!.participants.every((p) => p.ready);
    if (!allReady) {
      alert("모든 참가자가 준비 완료해야 다음 단계로 넘어갈 수 있습니다.");
      return;
    }

    setIsStarting(true);
    if (roomCode) {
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
    }
    // ✅ 1. 먼저 모든 참가자에게 메시지 전송 (방장 본인 포함)
    useWebRTCStore.getState().sendToAll("stage-change", { stage: "select-bg" });
    // ...existing code...
  };

  // 로딩 화면
  if (!roomInfo) {
    return (
      <div className="h-screen w-full bg-slate-50 text-slate-400 flex items-center justify-center">
        <div className="text-xl animate-pulse">방 정보를 불러오는 중...</div>
      </div>
    );
  }

  const participants = roomInfo.participants;

  // AI 영상 준비 상태
  const aiIsReady = aiVideoStatus?.status === "COMPLETED";
  const aiIdleUrl = aiVideoStatus?.idlePoseUrl ?? null;

  // 슬롯 구성: 참가자 3 + AI 1
  type SlotItem =
    | { type: "participant"; participant: (typeof participants)[number] | null }
    | { type: "ai" };
  const slots: SlotItem[] = [
    ...Array.from({ length: 3 }, (_, idx) => ({
      type: "participant",
      participant: participants[idx] || null,
    })),
    { type: "ai" },
  ];

  return (
    <div className="h-screen w-full bg-[#f0f9ff] text-slate-900 flex flex-col font-sans relative overflow-hidden">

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
          Re:meet
        </button>
      </nav>

      <header className="w-full shrink-0 flex flex-col items-center pt-[12vh] pb-[2vh] gap-4 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-2"
        >
          <span className="mt-2 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1"></span>
          <p className="text-slate-600 text-3xl font-light tracking-wide">
            함께 촬영할 멤버들을 확인하고 준비를 마쳐주세요.
          </p>
        </motion.div>

        {/* --- 배지 영역 --- */}
        <div className="flex items-center gap-[0.8rem] mt-2">
          {/* 내 정보 배지 */}
          <div className="flex items-center gap-2 px-5 py-1 bg-white/60 backdrop-blur-xl border border-white rounded-full shadow-sm shadow-sky-900/5">
            {isHostMemo && (
              <span className="text-sky-500 text-[0.65rem] font-black tracking-widest border border-sky-200 px-1.5 py-0.5 rounded-md bg-sky-50/50 mr-1">
                HOST
              </span>
            )}
            <span className="font-bold text-[0.85rem] text-slate-800">{user?.nickname}</span>
            <span className="text-[0.75rem] text-slate-500 font-medium">(나)</span>
          </div>

          {/* 방 정보 및 클릭 복사 영역 */}
          <div
            onClick={handleCopyCode}
            className="group flex items-center gap-3 text-slate-500 text-[0.85rem] font-medium bg-white/60 backdrop-blur-xl px-5 py-1 rounded-full border border-white cursor-pointer hover:bg-white/90 transition-all shadow-sm shadow-sky-900/5"
          >
            <div className="flex items-center gap-2">
              <span className="text-[0.75rem] opacity-50 font-bold uppercase tracking-tight">Room ID</span>
              <span className="font-bold text-slate-800 tracking-wider">{roomCode}</span>
            </div>
            <div className="text-sky-500 transition-transform group-hover:scale-110">
              {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
            </div>

            <div className="w-px h-3 bg-slate-200" />

            <div className="flex items-center gap-2">
              <span className="text-[0.75rem] opacity-50 font-bold uppercase tracking-tight">참가자</span>
              <span className="font-bold text-slate-800">{participants.length}/{MAX_PARTICIPANTS}</span>
            </div>
          </div>
        </div>
      </header>

      {/* --- Section 2: Main Video Grid --- */}
      <main className="flex-1 min-h-0 w-full flex items-center justify-center px-[5vw] py-2 relative z-10">
        <div className="grid grid-cols-2 gap-2 w-full max-w-220">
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
                className={`relative aspect-video rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 border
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
                        <span className="font-bold text-[0.8rem] text-slate-400 tracking-widest uppercase">Mate Loading</span>
                      </div>
                    )}
                    <div className="absolute top-4 left-5 bg-sky-500 text-white px-4 py-1.5 rounded-full text-[0.7rem] font-black tracking-widest shadow-lg uppercase">
                      {selectedAI?.name ?? "AI"} <span className="ml-1 text-sky-100 text-[0.7rem] font-medium tracking-wider">메이트</span>
                    </div>
                  </div>
                ) : participant ? (
                  <>
                    <video
                      ref={(el) => { if (participant.id) videoRefs.current[participant.id] = el; }}
                      autoPlay playsInline muted={isMe}
                      className="w-full h-full object-cover"
                      style={{ transform: "scaleX(-1)" }}
                    />
                    <div className="absolute top-4 left-5 bg-white/80 backdrop-blur-md px-4 py-1.5 rounded-full text-[0.85rem] font-bold text-slate-800 shadow-sm border border-white">
                      {participant.nickname} {isMe && <span className="text-sky-500 ml-1">나</span>}
                    </div>

                    {/* Ready Overlay */}
                    {isReady && (
                      <div className="absolute inset-0 bg-white/30 backdrop-blur-[1px] flex items-center justify-center">
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="bg-white/80 backdrop-blur-md text-sky-600 font-bold text-[0.9rem] tracking-[0.2em] uppercase px-6 py-2.5 rounded-full shadow-lg border border-sky-200"
                        >
                          Ready
                        </motion.div>
                      </div>
                    )}

                    {isMe && (
                      <div className="absolute top-5 right-8 flex gap-2 z-20">
                        <button onClick={toggleAudio} className={`p-3 rounded-full shadow-lg transition-all active:scale-90 ${isAudioEnabled ? "bg-white/90 text-slate-600 hover:bg-white" : "bg-rose-500 text-white"}`}>
                          {isAudioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                        </button>
                        <button onClick={toggleVideo} className={`p-3 rounded-full shadow-lg transition-all active:scale-90 ${isVideoEnabled ? "bg-white/90 text-slate-600 hover:bg-white" : "bg-rose-500 text-white"}`}>
                          {isVideoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
                        </button>
                      </div>
                    )}

                    {/* 연결 상태 오버레이 (WebRTC 미연결) */}
                    {!participant.connected && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
                        <div className="text-center">
                          <div className="w-8 h-8 border-4 border-sky-100 border-t-sky-500 rounded-full animate-spin mx-auto mb-2" />
                          <p className="text-slate-400 text-sm font-bold">
                            연결 중...
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 카메라 꺼짐 표시 (내 화면) */}
                    {isMe && !isVideoEnabled && (
                      <div className="absolute inset-0 bg-slate-100 flex items-center justify-center z-0">
                        <div className="text-center">
                          <VideoOff
                            size={40}
                            className="mx-auto mb-2 text-slate-300"
                          />
                          <p className="text-slate-400 text-sm">
                            카메라가 꺼져있습니다
                          </p>
                        </div>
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
        <div className="w-full max-w-300 flex items-center justify-between relative">

          {/* 중앙 배치된 준비 버튼 */}
          <div className="absolute left-1/2 -translate-x-1/2">
            <motion.button
              whileHover={!myReady ? { scale: 1.02, y: -2 } : {}}
              whileTap={{ scale: 0.98 }}
              onClick={handleReadyToggle}
              className={`px-24 py-4 rounded-2xl font-black text-[0.9rem] tracking-[0.15em] shadow-2xl transition-all duration-300 uppercase
                ${myReady
                  ? "bg-white text-sky-500 border-2 border-sky-500 shadow-sky-200"
                  : "bg-sky-500 text-white shadow-sky-200 hover:bg-sky-600"}`}
            >
              {myReady ? "준비완료" : "준비하기"}
            </motion.button>
          </div>

          {/* 우측 하단: 다음 단계 버튼 */}
          {isHostMemo && (
            <div className="ml-auto">
              <button
                className={`px-10 py-4 rounded-2xl text-[0.9rem] font-black tracking-widest transition-all duration-300 shadow-xl uppercase
                  ${!isStarting && roomInfo.participants.length > 0 && roomInfo.participants.every((p) => p.ready)
                    ? "bg-sky-500 text-white hover:bg-slate-800 active:scale-95"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"}`}
                onClick={handleStart}
                disabled={isStarting || !(roomInfo.participants.length > 0 && roomInfo.participants.every((p) => p.ready))}
              >
                {isStarting ? "이동 중..." : "배경 선택하러 가기"}
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Modals */}
      <InviteModal isOpen={isInviteModalOpen} onClose={() => setInviteModalOpen(false)} />
      {shouldShowRoomFullModal && <RoomFullModal onGoHome={() => navigate("/")} />}
    </div>
  );
}
