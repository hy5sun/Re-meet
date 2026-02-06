﻿﻿﻿// src/pages/prePhoto_2_WaitingRoom.tsx
import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Home, UserPlus, Mic, MicOff, Video, VideoOff, User } from "lucide-react";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import ImageDisplay from "@/components/common/ImageDisplay";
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
import { scheduleAvatarVoice } from "@/utils/voice";
import type { AvatarVideoStatusResponse } from "@/types/avatar";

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
    setParticipantReady, // RoomStore의 상태 업데이트 함수
  } = useRoomStore();

  // Session
  const { roomCode } = useSessionStore();
  const currentStage = useSessionStore((s) => s.currentStage);
  const selectedAvatarId = useSessionStore((s) => s.selectedAvatarId);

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
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const greetingEntryAtRef = useRef<number>(Date.now());
  const greetingScheduledRef = useRef(false);

  // AI 영상 상태 (5초 폴링)
  // 명세/구현 필드명 모두 대응 (avatarVideoId | videoId)
  const [aiVideoStatus, setAiVideoStatus] =
    useState<AvatarVideoStatusResponse | null>(null);
  const AI_FALLBACK_IMAGE = "/mock/poodle.jpg";
  const avatarVideoId = roomInfo?.avatarVideoId ?? roomInfo?.videoId ?? null;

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

  /**
   * 초기화
   */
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

    // ✅ 반드시 내 userId를 store에 먼저 세팅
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

        // ✅ 2. 미디어 스트림
        const mediaStream = await startStream();
        if (cancelled) return;

        // ✅ 3. WebRTC Store
        useWebRTCStore.getState().setMyStream(mediaStream);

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
        alert("방 입장에 실패했습니다.");
      }
    };

    initialize();

    return () => {
      cancelled = true;
      stopStream();
      leaveRoom();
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
      // ...existing code...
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
   * - 버튼 클릭 시 즉시 내 로컬 상태와 RoomStore 상태를 업데이트 (Optimistic Update)
   * - 서버로 상태 전송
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
  const handleStart = async () => {
    if (!isHostMemo) {
      alert("방장만 시작할 수 있습니다.");
      return;
    }
    
    // 모든 참가자가 ready 상태인지 확인
    const allReady = roomInfo!.participants.length > 0 && roomInfo!.participants.every((p) => p.ready);
    if (!allReady) {
      alert("모든 참가자가 준비 완료해야 다음 단계로 넘어갈 수 있습니다.");
      return;
    }
    
    // ✅ 1. 먼저 모든 참가자에게 메시지 전송 (방장 본인 포함)
    useWebRTCStore.getState().sendToAll("stage-change", { stage: "select-bg" });
    // ...existing code...
  };

  // 로딩 화면
  if (!roomInfo) {
    return (
      <div className="h-screen w-full bg-[#2A2D34] text-white flex items-center justify-center">
        <div className="text-xl">방 정보를 불러오는 중...</div>
      </div>
    );
  }

  const participants = roomInfo.participants;

  // AI ?? ?? ? ??
  const aiIsReady = aiVideoStatus?.status === "COMPLETED";
  const aiIdleUrl = aiVideoStatus?.idlePoseUrl ?? null;

  // ?? ??: ?? 3 + AI 1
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
    // Flex-col Layout: Header / Main(Grid) / Footer(Buttons)
    <div className="h-screen w-full bg-[#2A2D34] text-white flex flex-col font-sans overflow-hidden p-4 md:p-6">
      {/* --- Section 1: Header --- */}
      <div className="shrink-0 mb-4">
        <div className="relative flex items-center justify-center">
          {/* Debug Info (개발 모드 전용) */}
          {import.meta.env.DEV && (
            <div className="absolute top-0 left-0 p-3 bg-red-900/50 rounded-lg text-xs max-w-xs z-50 pointer-events-none hidden md:block opacity-50 hover:opacity-100">
              <p className="font-bold mb-1">🔍 Debug Info</p>
              <p>user.id: {user?.id || "null"}</p>
              <p>hostId: {roomInfo?.hostId || "null"}</p>
              <p>isHost: {isHostMemo ? "Yes" : "No"}</p>
            </div>
          )}

          <h1 className="text-[#3b82f6] text-xl font-bold text-center w-full">
            대기실 {isHostMemo && "👑"}
          </h1>

          <IconButton
            onClick={() => {
              if (confirm("대기실을 나가시겠습니까?")) {
                leaveRoom();
                navigate("/");
              }
            }}
            className="absolute right-0 hover:bg-white/10"
          >
            <Home className="w-8 h-8 text-[#3b82f6]" />
          </IconButton>
        </div>

        {/* 참가자 태그 리스트 */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {participants.map((participant) => (
            <div
              key={participant.id}
              className={`px-4 py-1.5 rounded-full font-bold text-sm shadow-lg transition-all border border-white/10 ${
                participant.ready
                  ? "bg-green-500 text-white"
                  : "bg-white/10 text-white"
              }`}
            >
              {participant.nickname}
              {participant.isHost && " 👑"}
              {participant.id === myUserId && " (나)"}
            </div>
          ))}

          {isHostMemo && !isFull() && (
            <button
              onClick={() => setInviteModalOpen(true)}
              className="px-4 py-1.5 bg-[#3b82f6] text-white rounded-full font-bold flex items-center gap-2 hover:bg-blue-500 transition-colors shadow-lg text-sm"
            >
              <UserPlus size={14} /> Invite
            </button>
          )}
        </div>

        <div className="mt-2 text-center text-xs text-gray-400">
          방 코드: <span className="font-mono text-white">{roomCode}</span>
          {" • "}
          참가자:{" "}
          <span className="text-white">
            {participants.length}/{MAX_PARTICIPANTS}
          </span>
        </div>
      </div>

      {/* --- Section 2: Main Video Grid --- */}
      <main className="flex-1 w-full flex flex-col items-center justify-center min-h-0 relative">
        <div className="grid grid-cols-2 grid-rows-2 gap-3 w-full h-full max-w-5xl place-items-stretch">
          {slots.map((slot, idx) => {
              // AI 슬롯은 별도로 렌더링
              if (slot.type === "ai") {
                return (
                  <div
                    key={`ai-slot-${idx}`}
                    className="relative rounded-2xl overflow-hidden bg-zinc-800 shadow-xl border border-white/5 w-full h-full flex items-center justify-center"
                  >
                    {aiIsReady && aiIdleUrl ? (
                      <video
                        src={aiIdleUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <ImageDisplay
                        src={AI_FALLBACK_IMAGE}
                        alt="AI avatar processing"
                        ratio="video"
                        className="w-full h-full filter blur-md"
                      />
                    )}

                    <div className="absolute bottom-4 left-4 font-bold text-lg drop-shadow-md bg-black/30 px-3 py-1 rounded-lg backdrop-blur-sm z-20">
                      AI 아바타
                    </div>

                    {!aiIsReady && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                        <div className="text-white text-sm font-bold">생성 중</div>
                      </div>
                    )}
                  </div>
                );
              }

              const participant = slot.participant;
            const cardBg = participant ? "bg-zinc-800" : "bg-[#14171D]";
            const isMe = participant?.id === myUserId;
            // RoomStore의 상태를 우선 사용 (동기화 로직에 의해 업데이트됨)
            const isReady = participant?.ready;

            return (
              <div
                key={participant?.id ?? `slot-${idx}`}
                className={`relative rounded-2xl overflow-hidden ${cardBg} shadow-xl border border-white/5 w-full h-full flex items-center justify-center group`}
              >
                {participant ? (
                  <>
                    <video
                      ref={(el) => {
                        videoRefs.current[participant.id] = el;
                      }}
                      autoPlay
                      playsInline
                      muted={isMe} // 나는 내 소리 안 들리게
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{ transform: "scaleX(-1)" }}
                    />

                    {/* 이름표 */}
                    <div className="absolute bottom-4 left-4 font-bold text-lg drop-shadow-md bg-black/30 px-3 py-1 rounded-lg backdrop-blur-sm z-20">
                      {participant.nickname} {isMe && "(나)"}
                    </div>

                    {/* Ready Overlay (준비 완료 시 화면 덮기) */}
                    {isReady && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-10 pointer-events-none">
                        <div className="text-[#3b82f6] font-black text-4xl italic tracking-tighter drop-shadow-2xl bg-white/10 px-6 py-2 rounded-xl backdrop-blur-sm border border-blue-500/30 animate-pulse">
                          Ready!
                        </div>
                      </div>
                    )}

                    {/* 미디어 컨트롤 (나일 때만) - z-index를 높여서(z-30) 오버레이보다 위에 배치 */}
                    {isMe ? (
                      <div className="absolute top-3 right-3 flex gap-2 z-30">
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // 이벤트 전파 방지
                            toggleAudio();
                          }}
                          className={`p-2 rounded-full transition-all backdrop-blur-sm cursor-pointer hover:scale-110 active:scale-95 ${
                            isAudioEnabled
                              ? "bg-black/30 hover:bg-black/50 text-white"
                              : "bg-red-500 hover:bg-red-600 text-white"
                          }`}
                        >
                          {isAudioEnabled ? (
                            <Mic size={18} />
                          ) : (
                            <MicOff size={18} />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // 이벤트 전파 방지
                            toggleVideo();
                          }}
                          className={`p-2 rounded-full transition-all backdrop-blur-sm cursor-pointer hover:scale-110 active:scale-95 ${
                            isVideoEnabled
                              ? "bg-black/30 hover:bg-black/50 text-white"
                              : "bg-red-500 hover:bg-red-600 text-white"
                          }`}
                        >
                          {isVideoEnabled ? (
                            <Video size={18} />
                          ) : (
                            <VideoOff size={18} />
                          )}
                        </button>
                      </div>
                    ) : (
                      // 상대방 상태 아이콘
                      <div className="absolute top-3 right-3 flex gap-2 z-20">
                        {!participant.audioEnabled && (
                          <div className="p-2 bg-red-500/80 rounded-full backdrop-blur-sm">
                            <MicOff size={14} />
                          </div>
                        )}
                        {!participant.videoEnabled && (
                          <div className="p-2 bg-red-500/80 rounded-full backdrop-blur-sm">
                            <VideoOff size={14} />
                          </div>
                        )}
                      </div>
                    )}

                    {/* 연결 상태 오버레이 (WebRTC 미연결) */}
                    {!participant.connected && (
                      <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
                        <div className="text-center">
                          <div className="text-3xl mb-2 animate-pulse">⏳</div>
                          <p className="text-white text-sm font-bold">
                            연결 중...
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 카메라 꺼짐 표시 (내 화면) - z-0으로 비디오와 동일 레벨로 두거나, 컨트롤보다 낮게 설정 */}
                    {isMe && !isVideoEnabled && (
                      <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center z-0">
                        <div className="text-center">
                          <VideoOff
                            size={40}
                            className="mx-auto mb-2 text-gray-500"
                          />
                          <p className="text-gray-500 text-sm">
                            카메라가 꺼져있습니다
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  // 빈 슬롯
                  <div className="text-zinc-600 font-bold text-center flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-2">
                      <User size={24} className="opacity-50" />
                    </div>
                    <p className="text-sm">참가자 대기 중</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* --- Section 3: Footer Buttons --- */}
      <div className="shrink-0 w-full max-w-5xl mx-auto h-20 grid grid-cols-3 items-center mt-4">
        <div className="flex justify-start"></div> {/* Spacer */}
        {/* Center: Ready Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleReadyToggle}
            className={`px-10 py-3 rounded-full font-bold text-lg shadow-xl transition-all min-w-40 ${
              myReady
                ? "bg-green-500 hover:bg-green-600 text-white ring-4 ring-green-500/30"
                : "bg-white hover:bg-gray-100 text-zinc-900"
            }`}
          >
            {myReady ? "준비 완료!" : "준비하기"}
          </Button>
        </div>
        {/* Right: Start Button (방장) */}
        <div className="flex justify-end">
          {isHostMemo && (
            <Button
              className={`px-8 py-3 rounded-full text-lg font-black shadow-xl transition-all ${
                roomInfo.participants.length > 0 && roomInfo.participants.every((p) => p.ready)
                  ? "bg-[#3b82f6] hover:bg-blue-500 text-white active:scale-95 animate-pulse"
                  : "bg-zinc-700 text-zinc-500 cursor-not-allowed"
              }`}
              onClick={handleStart}
              disabled={!(roomInfo.participants.length > 0 && roomInfo.participants.every((p) => p.ready))}
            >
              다음 단계로 넘어가기
            </Button>
          )}
        </div>
      </div>

      {/* Modals */}
      <InviteModal
        isOpen={isInviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
      />

      {shouldShowRoomFullModal && (
        <RoomFullModal onGoHome={() => navigate("/")} />
      )}
    </div>
  );
}
