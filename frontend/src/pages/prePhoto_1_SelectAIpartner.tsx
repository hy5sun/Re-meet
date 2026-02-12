/**
 * prePhoto_1_SelectAIpartner - AI 동반자(아바타) 및 영상(포즈) 선택 페이지
 *
 * [변경 내용]
 * 기존: 아바타 카드 클릭 → 선택/해제 토글 → "다음" 클릭 → 방 생성 (영상 자동 생성)
 * 변경: 아바타 카드 클릭 → 모달에서 영상 선택 → "다음" 클릭 → 방 생성 (선택된 영상 재사용)
 *
 * [왜 바꿨는가]
 * - 기존에는 방을 만들 때마다 AI 영상을 새로 생성하여 매번 대기 시간이 발생
 * - 이제 이미 만들어진 영상을 재사용하거나, 모달에서 새로 생성할 수 있음
 *
 * [핵심 변경 포인트]
 * 1. handlePartnerClick: 기존 선택/해제 토글 → 모달 열기로 변경
 * 2. handleVideoSelect: 모달에서 (avatar, videoId) 받아서 상태 저장
 * 3. handleNext: createRoom 호출 시 videoId를 함께 전달
 * 4. 버튼 활성화 조건: selectedPartner만 → selectedPartner && selectedVideoId 둘 다 필요
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Home, Plus, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import ImageDisplay from "@/components/common/ImageDisplay";
import AvatarVideoModal from "@/components/selectAI/AvatarVideoModal";
import { getAvatars } from "@/api/avatarService";
import { createRoom } from "@/api/roomService";
import { usePrePhotoStore } from "@/stores/prePhotoStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAvatarStore } from "@/stores/avatarStore";
import type { AvatarSummary } from "@/types/avatar";
import StepIndicator from "@/components/common/StepIndicator";

export default function PrePhotoSelectAIpartner() {
  const navigate = useNavigate();
  const { setReturnPath } = useAvatarStore();

  // 전역 저장소 (대기실/촬영에서 아바타 정보를 쓰기 위함)
  const { selectAI } = usePrePhotoStore();
  const setRoomCode = useSessionStore((s) => s.setRoomCode);
  const setSelectedAvatar = useSessionStore((s) => s.setSelectedAvatar);
  const user = useAuthStore((s) => s.user);

  // 화면 상태
  const [partners, setPartners] = useState<AvatarSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // [추가] 모달 상태: 어떤 아바타의 모달을 열 것인지
  // null이면 모달 닫힘, AvatarSummary면 해당 아바타의 영상 모달 열림
  const [modalAvatar, setModalAvatar] = useState<AvatarSummary | null>(null);

  // [변경] 기존에는 selectedPartner만 있었지만, 이제 selectedVideoId도 필요
  // 두 값이 모두 있어야 "다음으로 넘어가기" 버튼이 활성화됨
  const [selectedPartner, setSelectedPartner] = useState<AvatarSummary | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  // 아바타 목록 조회 (기존 로직 그대로)
  useEffect(() => {
    let cancelled = false;

    const fetchAvatars = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await getAvatars(1, 8);
        if (!cancelled) setPartners(data.avatars);
      } catch (error) {
        if (!cancelled) {
          setPartners([]);
          setErrorMsg("아바타 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAvatars();

    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * [변경] 아바타 카드 클릭 핸들러
   * 기존: 선택/해제 토글 (setSelectedPartner)
   * 변경: 해당 아바타의 영상 목록 모달을 열기 (setModalAvatar)
   */
  const handlePartnerClick = (partner: AvatarSummary) => {
    setModalAvatar(partner);
  };

  /**
   * [추가] 모달에서 영상 선택 완료 콜백
   * AvatarVideoModal에서 "선택하기" 버튼을 누르면 호출됨
   * - avatar: 선택된 아바타 정보 (카드에 "선택됨" 표시용)
   * - videoId: 선택된 영상 ID (createRoom 호출 시 전달용)
   */
  const handleVideoSelect = (avatar: AvatarSummary, videoId: string) => {
    setSelectedPartner(avatar);
    setSelectedVideoId(videoId);
    setModalAvatar(null); // 모달 닫기
  };

  /**
   * [변경] 다음 단계 이동 핸들러
   * 기존: createRoom({ avatarId }) → 백엔드에서 영상 자동 생성
   * 변경: createRoom({ avatarId, videoId }) → 선택된 영상 재사용 (새로 생성하지 않음)
   */
  const handleNext = async () => {
    if (!selectedPartner || !selectedVideoId) {
      alert("메이트와 포즈를 먼저 선택해주세요.");
      return;
    }
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    try {
      setIsCreating(true);
      setErrorMsg(null);

      // 카메라 권한 확인 (비디오 스트림은 필수)
      try {
        const testStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        testStream.getTracks().forEach((t) => t.stop());
      } catch {
        alert("카메라 권한이 필요합니다. 브라우저 설정에서 카메라 권한을 허용해주세요.");
        setIsCreating(false);
        return;
      }

      // 전역 상태에 아바타 정보 저장 (기존 로직 그대로)
      selectAI({
        id: selectedPartner.avatarId,
        name: selectedPartner.name,
        description: selectedPartner.description,
        imageUrl: selectedPartner.imageUrl,
      });
      setSelectedAvatar(selectedPartner.avatarId);

      // [변경] 방 생성 시 선택된 videoId를 함께 전달
      // 백엔드에서 videoId가 있으면 generateVideo()를 호출하지 않고 그대로 사용
      const roomCode = await createRoom({
        avatarId: selectedPartner.avatarId,
        videoId: selectedVideoId,
        backgroundPreviewId: null,
        totalCuts: 4,
      });
      setRoomCode(roomCode);
      navigate("/pre-photo/waiting-room");
    } catch (error: any) {
      console.error("[SelectAIpartner] 방 생성 실패:", error);
      const message = error?.response?.data?.message || error?.message || "방 생성에 실패했습니다.";
      setErrorMsg(message);
    } finally {
      setIsCreating(false);
    }
  };


  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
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

      {/* --- Section 1: Header (네비게이션 스타일 이식) --- */}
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

      <header className="w-full shrink-0 flex flex-col items-center pt-[12vh] gap-4 relative z-20">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-2"
        >
          <span className="mt-2 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1"></span>
          <p className="text-slate-600 text-3xl font-light tracking-wide">
            함께 촬영할 메이트를 선택하거나 새로 만들어보세요.
          </p>
          <p className="text-sm text-slate-400 mt-1">
            메이트를 클릭하면 포즈 선택 창이 열립니다. 포즈를 선택해야 다음 단계로 진행할 수 있습니다.
          </p>
        </motion.div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full mx-auto h-full min-h-0">

        <div className="w-full flex-1 flex flex-col justify-center min-h-0">
          <div className="flex gap-6 items-stretch overflow-x-auto w-full py-10 px-4 justify-start md:justify-center custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {partners.map((partner, idx) => (
                <motion.div
                  key={partner.avatarId}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ 
                    opacity: 1, 
                    scale: selectedPartner?.avatarId === partner.avatarId ? 1.05 : 1,
                    y: 0 
                  }}
                  whileHover={{ y: -10 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ 
                    delay: idx * 0.05,
                    type: "spring",
                    stiffness: 260,
                    damping: 20
                  }}
                  className={`group relative flex flex-col w-72 h-[58vh] shrink-0 rounded-[3rem] overflow-hidden border transition-colors duration-300 cursor-pointer 
                    ${selectedPartner?.avatarId === partner.avatarId
                      ? "ring-4 ring-sky-400 shadow-2xl shadow-sky-200/40"
                      : "bg-white/60 backdrop-blur-xl border-white hover:bg-white/80 shadow-xl shadow-sky-900/5"
                    }`}
                  onClick={() => handlePartnerClick(partner)}
                >
                  <div className="h-full w-full relative">
                    <ImageDisplay src={partner.imageUrl} alt={partner.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-linear-to-t from-slate-900/90 via-slate-900/10 to-transparent opacity-80" />
                    <div className="absolute bottom-0 left-0 right-0 p-8 flex flex-col gap-1">
                      <h3 className={`text-2xl font-bold transition-colors ${selectedPartner?.avatarId === partner.avatarId ? 'text-sky-300' : 'text-white'}`}>
                        {partner.name}
                      </h3>
                      <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed font-light opacity-90 whitespace-pre-line">
                        {partner.description}
                      </p>
                    </div>
                  </div>

                  {selectedPartner?.avatarId === partner.avatarId && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute top-6 right-6 z-20 bg-sky-500 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md uppercase tracking-wider"
                    >
                      Selected
                    </motion.div>
                  )}
                </motion.div>
              ))}

              {partners.length < 3 && <motion.div
                key="create-new"
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                whileHover={{ y: -10, backgroundColor: "rgba(255, 255, 255, 0.7)" }}
                whileTap={{ scale: 0.98 }}
                transition={{ delay: partners.length * 0.05, type: "spring", stiffness: 260, damping: 20 }}
                className="w-72 h-[58vh] shrink-0 rounded-[3rem] border-2 border-dashed border-sky-200 flex flex-col items-center justify-center bg-white/40 transition-all cursor-pointer group backdrop-blur-3xl"
                onClick={() => {
                  setReturnPath('/pre-photo/select-ai');
                  navigate("/AIgenerate/upload/image");
                }}
              >
                <motion.div
                  whileHover={{ rotate: 90, scale: 1.1 }}
                  className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4 transition-transform text-sky-400"
                >
                  <Plus className="w-8 h-8" />
                </motion.div>
                <span className="text-sm font-bold text-slate-500 group-hover:text-sky-600 uppercase tracking-widest">
                  새 메이트 추가하기
                </span>
              </motion.div>}
            </AnimatePresence>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="shrink-0 w-full max-w-xs"
        >
          <Button
            as={motion.button}
            whileHover={selectedPartner && selectedVideoId && !isCreating ? { scale: 1.02, y: -2 } : {}}
            whileTap={selectedPartner && selectedVideoId && !isCreating ? { scale: 0.98 } : {}}
            className={`w-full mb-4 py-4 rounded-2xl text-[13px] font-bold tracking-widest transition-all shadow-xl
              ${selectedPartner && selectedVideoId && !isCreating
                ? "bg-sky-500 text-white shadow-sky-200 hover:bg-sky-600"
                : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
            }`}
            disabled={!selectedPartner || !selectedVideoId || isCreating}
            onClick={handleNext}
          >
            {isCreating ? "방 생성 중..." : "다음 단계로 진행하기"}
          </Button>
        </motion.div>
      </main>

      {/* [추가] 영상 선택 모달: modalAvatar가 있을 때만 렌더링 */}
      {modalAvatar && (
        <AvatarVideoModal
          isOpen={true}
          avatar={modalAvatar}
          onClose={() => setModalAvatar(null)}
          onSelect={handleVideoSelect}
        />
      )}
    </div>
  );
}
