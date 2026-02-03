import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Home, Plus } from "lucide-react";

import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import ImageDisplay from "@/components/common/ImageDisplay";
import {
  usePrePhotoStore,
  type PrePhotoAIPartner,
} from "@/stores/prePhotoStore";
import { createRoom } from "@/api/roomService";
import { useSessionStore } from "@/stores/useSessionStore";
import { useAuthStore } from "@/stores/useAuthStore";

// Mock 데이터 (시안 1의 내용으로 업데이트)
const mockAIPartners: PrePhotoAIPartner[] = [
  {
    id: 1,
    name: "푸들이",
    description: "기분 안 좋을 때 말\n안 해도 알아주는 00이",
    imageUrl: "/mock/poodle.jpg",
  },
  {
    id: 2,
    name: "인절미",
    description: "말없어도 같이 있으면\n마음이 좀 편해지는 친구",
    imageUrl: "/mock/gold_retriever.jpg",
  },
  {
    id: 3,
    name: "000",
    description: "내가\n우리 할아버지",
    imageUrl: "/mock/grandpa.jpg",
  },
];

const PRE_PHOTO_STEPS = ["동반자 선택", "대기실", "배경 선택", "촬영 준비"];

export default function PrePhotoSelectAIpartner() {
  const navigate = useNavigate();
  // Avatar selection is host-local only: store in PrePhotoStore and/or SessionStore, never in RoomInfo or backend
  const { selectAI } = usePrePhotoStore();
  const setRoomCode = useSessionStore((s) => s.setRoomCode);
  const setSelectedAvatar = useSessionStore((s) => s.setSelectedAvatar);
  const user = useAuthStore((s) => s.user);
  const [selected, setSelected] = useState<PrePhotoAIPartner | null>(null);

  const handleSelect = (partner: PrePhotoAIPartner) => {
    setSelected(partner);
  };

  const handleNext = async () => {
    console.log("[DEBUG] handleNext user:", user, "selected:", selected);
    if (selected && user) {
      // Store avatar selection locally (host-only)
      selectAI(selected); // PrePhotoStore (UI only)
      setSelectedAvatar(selected.id.toString()); // SessionStore (host-only, not shared)
      // 방 생성: avatarVideoId, backgroundPreviewId는 null로 전달 (avatar is not shared)
      try {
        const roomCode = await createRoom({
          avatarVideoId: null, // never send avatar to backend
          backgroundPreviewId: null,
          totalCuts: 4,
        });
        setRoomCode(roomCode);
        navigate("/pre-photo/waiting-room");
      } catch (error: unknown) {
        console.error("방 생성 실패:", error);
        alert("방 생성에 실패했습니다.");
      }
    } else {
      if (!user) {
        console.warn("[DEBUG] handleNext: user가 null입니다. (로그인 필요)");
      }
      if (!selected) {
        console.warn("[DEBUG] handleNext: 아바타가 선택되지 않았습니다.");
      }
    }
  };

  return (
    // 시안 배경색 적용 (#23262d)
    <div className="min-h-screen bg-[#23262d] text-white flex flex-col overflow-hidden">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <IconButton onClick={() => navigate(-1)}>
          <ChevronLeft className="w-6 h-6 text-white" />
        </IconButton>
        {/* StepIndicator는 유지하되 디자인 흐름상 방해되면 나중에 위치를 조정해도 됩니다. */}
        <div className="opacity-0 md:opacity-100">
          <StepIndicator steps={PRE_PHOTO_STEPS} currentStep={0} />
        </div>
        <IconButton onClick={() => navigate("/")}>
          <Home className="w-8 h-8 text-[#3b82f6] fill-current" />
        </IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-7xl mx-auto">
        {/* 타이틀 */}
        <h1 className="text-3xl font-bold mb-12 text-center">
          사진을 같이 찍을 동반자를 선택해주세요
        </h1>

        {/* 카드 리스트 영역 */}
        <div className="flex gap-6 items-stretch mb-16 overflow-x-auto w-full pb-4 justify-center">
          {mockAIPartners.map((partner) => (
            <div
              key={partner.id}
              className={`relative flex flex-col w-64 shrink-0 rounded-3xl overflow-hidden transition-all cursor-pointer shadow-2xl ${
                selected?.id === partner.id
                  ? "ring-4 ring-[#3b82f6] scale-105"
                  : "opacity-90 hover:opacity-100"
              }`}
              onClick={() => handleSelect(partner)}
            >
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
            onClick={() => navigate("/upload/image")}
          >
            <div className="w-14 h-14 rounded-full border-2 border-white flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <span className="text-sm font-medium text-zinc-300">
              아바타 생성
            </span>
          </div>
        </div>

        {/* 하단 다음 버튼 */}
        <div className="flex justify-center w-full">
          <Button
            variant="primary"
            className={`px-16 py-4 rounded-full text-lg font-bold transition-all ${
              selected
                ? "bg-[#3b82f6] hover:bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.4)]"
                : "bg-zinc-700 opacity-50"
            }`}
            disabled={!selected}
            onClick={handleNext}
          >
            다음으로 넘어가기
          </Button>
        </div>
      </main>
    </div>
  );
}
