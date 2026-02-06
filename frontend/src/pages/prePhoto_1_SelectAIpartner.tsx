import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Home, Plus } from "lucide-react";

import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import ImageDisplay from "@/components/common/ImageDisplay";
import { getAvatars } from "@/api/avatarService";
import { createRoom } from "@/api/roomService";
import { usePrePhotoStore } from "@/stores/prePhotoStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAvatarStore } from "@/stores/avatarStore";
import type { AvatarSummary } from "@/types/avatar";

const PRE_PHOTO_STEPS = ["동반자 선택", "대기실", "배경 선택", "촬영 준비"];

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
  const [selectedPartner, setSelectedPartner] = useState<AvatarSummary | null>(
    null
  );
  const [isCreating, setIsCreating] = useState(false);

  // 아바타 목록 조회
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

  // 아바타 카드 클릭 시 선택/해제
  const handlePartnerClick = (partner: AvatarSummary) => {
    if (selectedPartner?.avatarId === partner.avatarId) {
      // 이미 선택된 아바타를 다시 클릭하면 해제
      setSelectedPartner(null);
    } else {
      setSelectedPartner(partner);
    }
  };

  // 다음 단계 이동
  const handleNext = async () => {
    if (!selectedPartner) {
      alert("아바타를 먼저 선택해주세요.");
      return;
    }
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    try {
      setIsCreating(true);
      setErrorMsg(null);

      // 전역 상태에 아바타 정보 저장
      selectAI({
        id: selectedPartner.avatarId,
        name: selectedPartner.name,
        description: selectedPartner.description,
        imageUrl: selectedPartner.imageUrl,
      });
      setSelectedAvatar(selectedPartner.avatarId);

      // 방 생성 시 avatarId 전달 → 백엔드에서 새 영상 생성 시작
      const roomCode = await createRoom({
        avatarId: selectedPartner.avatarId,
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
    <div className="min-h-screen bg-[#23262d] text-white flex flex-col overflow-hidden">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <IconButton onClick={() => navigate(-1)}>
          <ChevronLeft className="w-6 h-6 text-white" />
        </IconButton>
        <div className="opacity-0 md:opacity-100">
          <StepIndicator type="prePhoto" steps={PRE_PHOTO_STEPS} currentStep={0} />
        </div>
        <IconButton onClick={() => navigate("/")}>
          <Home className="w-8 h-8 text-[#3b82f6] fill-current" />
        </IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-12 text-center">
          사진을 같이 찍을 동반자를 선택해주세요
        </h1>

        {loading && (
          <p className="mb-6 text-sm text-zinc-400">아바타 목록 로딩 중...</p>
        )}
        {errorMsg && (
          <p className="mb-6 text-sm text-red-400">{errorMsg}</p>
        )}

        {/* 아바타 카드 목록 */}
        <div className="flex gap-6 items-stretch mb-16 overflow-x-auto w-full pb-4 justify-center">
          {partners.map((partner) => (
            <div
              key={partner.avatarId}
              className={`relative flex flex-col w-64 shrink-0 rounded-3xl overflow-hidden transition-all cursor-pointer shadow-2xl ${
                selectedPartner?.avatarId === partner.avatarId
                  ? "ring-4 ring-[#3b82f6] scale-105"
                  : "opacity-90 hover:opacity-100"
              }`}
              onClick={() => handlePartnerClick(partner)}
            >
              {/* 선택됨 표시 */}
              {selectedPartner?.avatarId === partner.avatarId && (
                <div className="absolute top-3 right-3 z-10 bg-[#3b82f6] text-white text-xs font-bold px-2 py-1 rounded-full">
                  선택됨
                </div>
              )}
              <div className="h-72 w-full">
                <ImageDisplay
                  src={partner.imageUrl}
                  alt={partner.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="bg-white/95 p-4 min-h-22.5">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-zinc-900 font-bold text-lg">
                    {partner.name}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 leading-snug whitespace-pre-line">
                  {partner.description}
                </p>
              </div>
            </div>
          ))}

          {/* 아바타 생성 카드 */}
          <div
            className="w-64 shrink-0 rounded-3xl border-2 border-dashed border-zinc-400 flex flex-col items-center justify-center bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            onClick={() => {
              setReturnPath('/pre-photo/select-ai'); // [추가] 여기로 복귀 설정
              navigate("/AIgenerate/upload/image");
            }}          
          >
            <div className="w-14 h-14 rounded-full border-2 border-white flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <span className="text-sm font-medium text-zinc-300">
              아바타 생성
            </span>
          </div>
        </div>

        {/* 다음 버튼 */}
        <div className="flex justify-center w-full">
          <Button
            variant="primary"
            className={`px-16 py-4 rounded-full text-lg font-bold transition-all ${
              selectedPartner && !isCreating
                ? "bg-[#3b82f6] hover:bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.4)]"
                : "bg-zinc-700 opacity-50"
            }`}
            disabled={!selectedPartner || isCreating}
            onClick={handleNext}
          >
            {isCreating ? "방 생성 중..." : "다음으로 넘어가기"}
          </Button>
        </div>
      </main>
    </div>
  );
}
