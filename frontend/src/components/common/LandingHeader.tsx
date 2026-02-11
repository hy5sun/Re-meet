import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, X, Home, LogOut } from "lucide-react"; // Home 아이콘 추가
import JoinRoomModal from "@/components/modals/JoinRoomModal";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUIStore } from "@/stores/uiStore";
import { useLocation } from "react-router-dom";
import { useAvatarStore } from "@/stores/avatarStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { usePhotoBoothStore } from "@/stores/photoBoothStore";
import { usePrePhotoStore } from "@/stores/prePhotoStore";
// useSessionStore, usePhotoBoothStore, usePrePhotoStore는 getState()로 직접 접근


/**
 * 랜딩/앨범 등에서 공통으로 재사용하는 헤더.
 * - 햄버거 메뉴 열기/닫기
 * - 메뉴 항목 라우팅
 * - 방 입장 코드 입력 모달 표시
 */
export default function LandingHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setReturnPath } = useAvatarStore();
  const { leaveRoom, isConnected, myStream } = useWebRTCStore();

  const { user, logout, isAuthenticated } = useAuthStore();
  const { openLoginModal } = useUIStore();

  // 좌측 사이드 메뉴(드로어) 열림 상태.
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // 방 입장 모달 열림 상태.
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  // 방 코드 입력값.
  const [roomCode, setRoomCode] = useState("");

  // 메뉴 공통 버튼 스타일 (주요 기능용)
  const menuItemClass =
    "w-full rounded-2xl px-4 py-3 text-left text-xl font-semibold text-slate-700 transition-all hover:bg-white/70 hover:text-sky-600 active:scale-95";

  // 메뉴를 닫는 공통 유틸.
  const closeMenu = () => setIsMenuOpen(false);

  // 라우트 이동 공통 유틸 (이동 전에 메뉴를 닫는다).
  const move = (path: string) => {
    closeMenu();

    // 공개 페이지(예: 홈, 앨범 등)가 아니라면 로그인 체크
    const protectedRoutes = ["/pre-photo", "/AIgenerate/upload", "/mypage", "/album"];
    const isProtected = protectedRoutes.some(route => path.startsWith(route));

    if (isProtected && !isAuthenticated) {
      openLoginModal();
      return;
    }

    // 포토 세션 관련 페이지에서 벗어날 때 모든 연결 해제 및 상태 초기화
    const sessionRoutes = ["/pre-photo", "/booth", "/after-photo"];
    const isLeavingSession = sessionRoutes.some(route => location.pathname.startsWith(route))
      && !sessionRoutes.some(route => path.startsWith(route));

    if (isLeavingSession || (path === "/" && isConnected)) {
      if (isConnected) {
        leaveRoom();
      }
      if (myStream) {
        myStream.getTracks().forEach(track => track.stop());
      }
      useSessionStore.getState().reset();
      usePhotoBoothStore.getState().clearAllMedia();
      usePhotoBoothStore.getState().setEnhancedImageUrl(null);
      usePhotoBoothStore.getState().setLatestCutUrl(null);
      usePrePhotoStore.getState().reset();
    }

    // 동반자 생성으로 이동하는 경우에만 현재 경로 저장
    if (path === "/AIgenerate/upload/image") {
       // 만약 현재 페이지가 이미 생성 페이지라면 저장하지 않음 (선택사항)
       setReturnPath(location.pathname);
    }

    navigate(path);
  };

  // 방 입장 모달 열기 (메뉴는 닫고 모달만 연다).
  const openJoinModal = () => {
    closeMenu();
    setIsJoinModalOpen(true);
  };

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    alert("성공적으로 로그아웃되었습니다.");
    navigate('/'); // 로그아웃 후 메인으로 이동
  };

  return (
    <>
      {/* 상단 고정 헤더: 햄버거 + 로고 */}
      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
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
        className={`fixed left-0 top-0 z-85 h-full w-[min(22rem,82vw)] border-r border-white/70 bg-white/80 px-5 pt-24 shadow-2xl backdrop-blur-2xl transition-transform duration-300 md:px-6 md:pt-24 ${
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {isAuthenticated ? (
            <>
              {/* 유저 정보 섹션 */}
              <div className="pb-6 mb-4 border-b border-slate-200/50 px-4">
                <span className="text-l font-bold text-slate-800 block">
                  안녕하세요, {' '}                  
                  <span className="text-xl font-extrabold text-sky-600">
                    {user?.nickname}님
                  </span>
                </span>
              </div>
              
              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <div className="space-y-1">
                  {/* [차별화된 스타일] 홈으로 버튼: 리스트 최상단 배치 */}
                  <button 
                    type="button" 
                    onClick={() => move("/")} 
                    className="group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg font-medium text-slate-400 transition-all hover:text-sky-600 mb-1"
                  >
                    <Home size={20} strokeWidth={2} className="transition-transform group-hover:-translate-y-0.5" />
                    <span>홈으로 돌아가기</span>
                  </button>

                  {/* 시각적 구분을 위한 연한 라인 */}
                  <div className="h-px w-full bg-slate-200/40 my-3 mx-2" />

                  {/* 주요 기능 메뉴들 */}
                  <button type="button" onClick={() => move("/pre-photo/select-ai")} className={menuItemClass}>
                    사진 찍기
                  </button>
                  <button type="button" onClick={openJoinModal} className={menuItemClass}>
                    방 코드 입장
                  </button>
                  <button type="button" onClick={() => move("/album")} className={menuItemClass}>
                    앨범
                  </button>
                  <button type="button" onClick={() => move("/AIgenerate/upload/image")} className={menuItemClass}>
                    메이트 추가하기
                  </button>
                  <button type="button" onClick={() => move("/mypage")} className={menuItemClass}>
                    마이페이지
                  </button>
                </div>
              </div>

              {/* 하단 로그아웃 섹션 */}
              <div className="mt-auto pb-10 pt-4 border-t border-slate-200/40">
                <button
                  onClick={handleLogout}
                  className="group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg font-medium text-slate-400 transition-all hover:bg-red-50 hover:text-red-500"
                >
                  <LogOut size={20} strokeWidth={2} className="transition-transform group-hover:translate-x-0.5" />
                  <span>로그아웃</span>
                </button>
              </div>
            </>
          ) : (
            /* 비로그인 상태 */
            <div className="space-y-2">
              <button 
                type="button" 
                onClick={() => { closeMenu(); openLoginModal(); }} 
                className={menuItemClass}
              >
                로그인
              </button>
              <button 
                type="button" 
                onClick={() => move("/signup")} 
                className={menuItemClass}
              >
                회원가입
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* 방 입장 모달 */}
      <JoinRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => {
          setIsJoinModalOpen(false);
          setRoomCode(""); 
        }}
        value={roomCode}
        onChange={setRoomCode}
        onConfirm={() => {
          console.log("join room code:", roomCode);
          setIsJoinModalOpen(false);
          setRoomCode("");
        }}
      />
    </>
  );
}