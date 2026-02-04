import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import JoinRoomModal from "@/components/modals/JoinRoomModal";

/**
 * 랜딩/앨범 등에서 공통으로 재사용하는 헤더.
 * - 햄버거 메뉴 열기/닫기
 * - 메뉴 항목 라우팅
 * - 방 입장 코드 입력 모달 표시
 */
export default function LandingHeader() {
  const navigate = useNavigate();

  // 좌측 사이드 메뉴(드로어) 열림 상태.
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // 방 입장 모달 열림 상태.
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  // 방 코드 입력값.
  const [roomCode, setRoomCode] = useState("");

  // 메뉴 공통 버튼 스타일.
  const menuItemClass =
    "w-full rounded-2xl px-4 py-3 text-left text-xl font-semibold text-slate-700 transition-colors hover:bg-white/70 hover:text-sky-600";

  // 메뉴를 닫는 공통 유틸.
  const closeMenu = () => setIsMenuOpen(false);

  // 라우트 이동 공통 유틸 (이동 전에 메뉴를 닫는다).
  const move = (path: string) => {
    closeMenu();
    navigate(path);
  };

  // 방 입장 모달 열기 (메뉴는 닫고 모달만 연다).
  const openJoinModal = () => {
    closeMenu();
    setIsJoinModalOpen(true);
  };

  return (
    <>
      {/* 상단 고정 헤더: 햄버거 + 로고 */}
      <nav className="fixed -top-1 z-[90] flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        {/* 햄버거 버튼: 사이드 메뉴 토글 */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          className="-ml-1 rounded-full p-2 transition-colors hover:bg-white/20"
          aria-label="메뉴 열기/닫기"
        >
          {isMenuOpen ? (
            <X size={30} strokeWidth={1.5} />
          ) : (
            <Menu size={30} strokeWidth={1.5} />
          )}
        </button>

        {/* 로고 버튼: 홈으로 이동 */}
        <button
          type="button"
          onClick={() => move("/")}
          className="text-xl font-medium tracking-tighter text-slate-900"
        >
          Re:meet
        </button>
      </nav>

      {/* 좌측 사이드 메뉴 (햄버거로 열고 닫는 드로어) */}
      <aside
        className={`fixed left-0 top-0 z-[85] h-full w-[min(22rem,82vw)] border-r border-white/70 bg-white/70 px-5 pt-24 shadow-2xl backdrop-blur-2xl transition-transform duration-300 md:px-6 md:pt-28 ${
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-2">
          {/* 사진 촬영 시작 페이지 */}
          <button type="button" onClick={() => move("/pre-photo/select-ai")} className={menuItemClass}>
            사진 찍기
          </button>

          {/* 방 입장 버튼 */}
          <button type="button" onClick={openJoinModal} className={menuItemClass}>
            방 입장하기
          </button>

          {/* 앨범 페이지 */}
          <button type="button" onClick={() => move("/album")} className={menuItemClass}>
            앨범
          </button>

          {/* 동반자 생성(사진 업로드) 페이지 */}
          <button type="button" onClick={() => move("/upload/image")} className={menuItemClass}>
            동반자 생성
          </button>
          
          {/* 마이페이지 */}
          <button type="button" onClick={() => move("/mypage")} className={menuItemClass}>
            마이페이지
          </button>
        </div>
      </aside>

      {/* 방 입장 모달: aside 밖에서 렌더링 */}
      <JoinRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => {
          setIsJoinModalOpen(false);
          setRoomCode(""); // 모달 닫을 때 입력값 초기화
        }}
        value={roomCode}
        onChange={setRoomCode}
        onConfirm={() => {
          // TODO: 방 코드 입장 로직 연결
          console.log("join room code:", roomCode);
          setIsJoinModalOpen(false);
          setRoomCode(""); // 확인 후 입력값 초기화
        }}
      />
    </>
  );
}
