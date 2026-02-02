import { Menu, X } from "lucide-react";

interface LandingHeaderProps {
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onLogoClick?: () => void;
  onPhotoClick: () => void;
  onJoinClick: () => void;
  onAlbumClick: () => void;
  onMyPageClick: () => void;
}

export default function LandingHeader({
  isMenuOpen,
  onToggleMenu,
  onLogoClick,
  onPhotoClick,
  onJoinClick,
  onAlbumClick,
  onMyPageClick,
}: LandingHeaderProps) {
  const menuItemClass =
    "w-full rounded-2xl px-4 py-3 text-left text-xl font-semibold text-slate-700 transition-colors hover:bg-white/70 hover:text-sky-600";

  const handleLogoClick = () => {
    if (onLogoClick) {
      onLogoClick();
      return;
    }
    window.location.assign("/");
  };

  return (
    <>
      <nav className="fixed -top-1 z-[90] flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <button
          type="button"
          onClick={onToggleMenu}
          className="-ml-1 rounded-full p-2 transition-colors hover:bg-white/20"
          aria-label="메뉴 열기/닫기"
        >
          {isMenuOpen ? (
            <X size={30} strokeWidth={1.5} />
          ) : (
            <Menu size={30} strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={handleLogoClick}
          className="text-xl font-medium tracking-tighter text-slate-900"
        >
          Re:meet
        </button>
      </nav>

      <aside
        className={`fixed left-0 top-0 z-[85] h-full w-[min(22rem,82vw)] border-r border-white/70 bg-white/70 px-5 pt-24 shadow-2xl backdrop-blur-2xl transition-transform duration-300 md:px-6 md:pt-28 ${
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-2">
          <button type="button" onClick={onPhotoClick} className={menuItemClass}>
            사진 찍기
          </button>
          <button type="button" onClick={onJoinClick} className={menuItemClass}>
            방 입장하기
          </button>
          <button type="button" onClick={onAlbumClick} className={menuItemClass}>
            앨범
          </button>
          <button type="button" onClick={onMyPageClick} className={menuItemClass}>
            마이페이지
          </button>
        </div>
      </aside>
    </>
  );
}
