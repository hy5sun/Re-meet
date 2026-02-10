import { useEffect, useState } from "react";
import { Download, Play, X, Camera, Calendar, ChevronLeft, ChevronRight } from "lucide-react"; 
import { motion, AnimatePresence } from "framer-motion";
import LandingHeader from "@/components/common/LandingHeader";
import { fetchMyAlbum } from "@/api/albumService";

type AlbumItem = {
  resultId: string;
  roomId: string;
  finalImageUrl: string | null;
  timelapseUrl: string | null;
  createdAt: string;
};

export default function AlbumPage() {
  const [photos, setPhotos] = useState<AlbumItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timelapseUrl, setTimelapseUrl] = useState<string | null>(null);

  // ------------------- 페이징 로직 추가 ------------------
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0); // 전체 아이템 개수 (서버에서 준다고 가정)
  const pageSize = 9; // 한 페이지에 9개씩 (3개씩 3줄)
  
  // 전체 페이지 수 계산
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false,
      }).format(date);
    } catch (e) {
      return dateString;
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadAlbum = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        // 현재 페이지와 사이즈를 파라미터로 전달
        const response = await fetchMyAlbum({ page: currentPage, size: pageSize });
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
  }, [currentPage]); // 페이지가 바뀔 때마다 재호출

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

  return (
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-x-hidden font-sans">
      
      {/* 배경 스타일 생략(기존과 동일) */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />
      <motion.div animate={{ filter: ["blur(60px) saturate(1.0)", "blur(60px) saturate(1.4)", "blur(60px) saturate(1.0)"] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/40 mix-blend-multiply blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/40 mix-blend-multiply blur-3xl" />
      </motion.div>

      <LandingHeader />
      
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-24 md:px-10 md:py-32">
        
        <div className="mb-12 md:mb-16">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-2 block text-xs font-bold uppercase tracking-[0.3em] text-sky-600">
            My Memories
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl md:text-5xl font-light tracking-tight text-slate-900">
            앨범
          </motion.h1>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white/30 rounded-[2.5rem] backdrop-blur-sm border border-white/40">
            <div className="animate-pulse text-slate-500 font-medium tracking-widest">앨범을 불러오는 중...</div>
          </div>
        ) : errorMessage ? (
          <div className="flex flex-col items-center justify-center py-20 bg-rose-50/30 rounded-[2.5rem] backdrop-blur-sm border border-rose-100/40 text-rose-500">{errorMessage}</div>
        ) : photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white/30 rounded-[2.5rem] backdrop-blur-sm border border-white/40">
            <Camera className="w-12 h-12 text-slate-300 mb-4" strokeWidth={1.5} />
            <p className="text-slate-400 font-medium tracking-wide">아직 저장된 사진이 없습니다.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
              {photos.map((photo, index) => (
                <motion.article
                  key={photo.resultId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * index }}
                  className="group relative aspect-4/3 w-full rounded-[2.5rem] overflow-hidden bg-white shadow-xl shadow-sky-900/5 hover:shadow-2xl hover:shadow-sky-400/20 transition-all duration-500 hover:-translate-y-2 border border-white/80"
                >
                  <div className="h-full w-full overflow-hidden relative bg-slate-100">
                    {photo.finalImageUrl ? (
                      <img
                        src={photo.finalImageUrl}
                        alt={`Result ${photo.resultId}`}
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">이미지 없음</div>
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-slate-900/90 via-slate-900/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 flex flex-col gap-2 md:gap-4">
                      <div className="flex items-center gap-2 text-white/90">
                        <Calendar size={14} className="text-sky-400" />
                        <span className="text-[10px] font-bold tracking-widest uppercase opacity-80">Taken At</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg md:text-xl font-medium text-white tracking-tight">{formatDate(photo.createdAt)}</h3>
                        <div className="flex gap-2">
                          {photo.finalImageUrl && (
                            <button onClick={() => handleDownload(photo.finalImageUrl!, `re-meet-${photo.resultId}.jpg`)} className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-white/20 hover:bg-white/90 hover:text-sky-600 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300">
                              <Download size={18} />
                            </button>
                          )}
                          {photo.timelapseUrl && (
                            <button onClick={() => setTimelapseUrl(photo.timelapseUrl)} className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-sky-500/80 hover:bg-sky-500 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300 shadow-lg shadow-sky-500/20">
                              <Play size={18} fill="currentColor" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            {/* ---------------- 페이지네이션 UI ---------------- */}
            <div className="mt-20 flex justify-center items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-sky-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={20} />
              </button>

              {/* 간단한 페이지 숫자 표시 */}
              <div className="flex items-center gap-2 px-4">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${
                      currentPage === i + 1 
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-200" 
                      : "bg-white text-slate-400 hover:bg-slate-50 border border-slate-100"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-400 hover:text-sky-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </>
        )}
      </main>

      {/* 모달 생략(기존과 동일) */}
      <AnimatePresence>
        {timelapseUrl && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-lg" onClick={() => setTimelapseUrl(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-4xl bg-white/90 rounded-4xl overflow-hidden shadow-2xl border border-white/80 p-2" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setTimelapseUrl(null)} className="absolute right-6 top-6 z-10 p-2 bg-white/50 hover:bg-white rounded-full transition-all text-slate-500 hover:text-slate-800 shadow-sm backdrop-blur-md">
                <X size={24} />
              </button>
              <div className="w-full h-full rounded-4xl overflow-hidden bg-black aspect-video">
                <video src={timelapseUrl} controls autoPlay className="w-full h-full" />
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