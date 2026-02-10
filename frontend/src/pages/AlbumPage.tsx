import { useEffect, useState } from "react";
import { Download, Play, X, Camera, Calendar } from "lucide-react"; 
import { motion, AnimatePresence } from "framer-motion"; // 애니메이션 추가
import LandingHeader from "@/components/common/LandingHeader";
import { fetchMyAlbum } from "@/api/albumService";

// 앨범 항목 타입 정의
type AlbumItem = {
  resultId: string;
  roomId: string;
  finalImageUrl: string | null;
  timelapseUrl: string | null;
  createdAt: string;
};

export default function AlbumPage() {
  // ------------------- 기존 로직 유지 ------------------
  const [photos, setPhotos] = useState<AlbumItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timelapseUrl, setTimelapseUrl] = useState<string | null>(null);

  // 날짜 가독성을 위한 포맷팅 함수
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date);
    } catch (e) {
      return dateString; // 파싱 실패 시 원본 반환
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadAlbum = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetchMyAlbum({ page: 1, size: 10 });
        if (!isMounted) return;
        const items = Array.isArray(response?.data?.results) ? response.data.results : [];
        setPhotos(items);
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage("앨범 데이터를 불러오는 데 실패했습니다.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadAlbum();
    return () => { isMounted = false; };
  }, []);

  const handleDownload = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  };
  // ------------------- 로직 끝 ------------------

  return (
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-x-hidden font-sans">
      
      {/* 마이페이지 스타일 배경: 노이즈 질감 */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />
      
      {/* 마이페이지 스타일 배경: 애니메이션 블롭 */}
      <motion.div
        animate={{
          filter: ["blur(60px) saturate(1.0)", "blur(60px) saturate(1.4)", "blur(60px) saturate(1.0)"],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <motion.div
          animate={{ x: [-50, 50, -50], y: [-30, 30, -30], scale: [1, 1.1, 1] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/40 mix-blend-multiply blur-3xl"
        />
        <motion.div
          animate={{ x: [30, -30, 30], y: [20, -20, 20], scale: [1.1, 0.9, 1.1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/40 mix-blend-multiply blur-3xl"
        />
      </motion.div>

      <LandingHeader />
      
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-24 md:px-10 md:py-32">
        
        {/* Title Section: 마이페이지 타이틀 스타일 계승 */}
        <div className="mb-12 md:mb-16">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-2 block text-xs font-bold uppercase tracking-[0.3em] text-sky-600"
          >
            My Memories
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-light tracking-tight text-slate-900"
          >
            앨범
          </motion.h1>
        </div>

        {/* 상태별 그리드 렌더링 */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white/30 rounded-[2.5rem] backdrop-blur-sm border border-white/40">
            <div className="animate-pulse text-slate-500 font-medium tracking-widest">앨범을 불러오는 중...</div>
          </div>
        ) : errorMessage ? (
          <div className="flex flex-col items-center justify-center py-20 bg-rose-50/30 rounded-[2.5rem] backdrop-blur-sm border border-rose-100/40 text-rose-500">
            {errorMessage}
          </div>
        ) : photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white/30 rounded-[2.5rem] backdrop-blur-sm border border-white/40">
            <Camera className="w-12 h-12 text-slate-300 mb-4" strokeWidth={1.5} />
            <p className="text-slate-400 font-medium tracking-wide">아직 저장된 사진이 없습니다.</p>
          </div>
        ) : (
          /* 앨범 그리드: 마이페이지 AI 동반자 목록 스타일 */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
            {photos.map((photo, index) => (
              <motion.article
                key={photo.resultId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="group relative flex flex-col h-[28rem] rounded-[2.5rem] overflow-hidden bg-white shadow-xl shadow-sky-900/5 hover:shadow-2xl hover:shadow-sky-400/20 transition-all duration-500 hover:-translate-y-2 border border-white/80"
              >
                {/* 이미지 영역 */}
                <div className="h-full w-full overflow-hidden relative">
                  {photo.finalImageUrl ? (
                    <img
                      src={photo.finalImageUrl}
                      alt={`Result ${photo.resultId}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 text-sm">
                      이미지 없음
                    </div>
                  )}
                  
                  {/* 그라데이션 오버레이 (마이페이지 카드 스타일) */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                  
                  {/* 카드 내부 정보 및 버튼 */}
                  <div className="absolute bottom-0 left-0 right-0 p-8 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-white/90">
                      <Calendar size={14} className="text-sky-400" />
                      <span className="text-xs font-bold tracking-widest uppercase opacity-80">Taken At</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-medium text-white tracking-tight">
                        {/* 가독성 좋게 포맷팅된 날짜 적용 */}
                        {formatDate(photo.createdAt)}
                      </h3>
                      
                      <div className="flex gap-2">
                        {/* 사진 다운로드 버튼 */}
                        {photo.finalImageUrl && (
                          <button
                            onClick={() => handleDownload(photo.finalImageUrl!, `re-meet-${photo.resultId}.jpg`)}
                            className="w-11 h-11 rounded-2xl bg-white/20 hover:bg-white/90 hover:text-sky-600 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300"
                            title="사진 다운로드"
                          >
                            <Download size={20} />
                          </button>
                        )}
                        {/* 타임랩스 재생 버튼 */}
                        {photo.timelapseUrl && (
                          <button
                            onClick={() => setTimelapseUrl(photo.timelapseUrl)}
                            className="w-11 h-11 rounded-2xl bg-sky-500/80 hover:bg-sky-500 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300 shadow-lg shadow-sky-500/20"
                            title="타임랩스 보기"
                          >
                            <Play size={20} fill="currentColor" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </main>

      {/* ---------------- 타임랩스 비디오 모달 (마이페이지 모달 스타일) ---------------- */}
      <AnimatePresence>
        {timelapseUrl && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-lg">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white/90 rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/80 p-2"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 닫기 버튼 */}
              <button
                onClick={() => setTimelapseUrl(null)}
                className="absolute right-6 top-6 z-10 p-2 bg-white/50 hover:bg-white rounded-full transition-all text-slate-500 hover:text-slate-800 shadow-sm backdrop-blur-md"
              >
                <X size={24} />
              </button>
              
              <div className="w-full h-full rounded-[2rem] overflow-hidden bg-black">
                <video
                  src={timelapseUrl}
                  controls
                  autoPlay
                  className="w-full h-full"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 py-12 text-center text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400/60">
        © 2026 re:meet studio. all memories reserved.
      </footer>
    </div>
  );
}