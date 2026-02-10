import { useEffect, useState, useMemo } from "react";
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

  // --- 페이징 및 데이터 카운트 상태 ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0); 
  const pageSize = 9; // 3x3 그리드 유지
  
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  // 날짜 포맷팅 (년, 월, 일 표시용)
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date);
    } catch (e) { return ""; }
  };

  // 월별 그룹화를 위한 날짜 포맷팅 (YYYY.MM)
  const getMonthKey = (dateString: string) => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}.${month}`;
  };

  // --- 데이터 불러오기 ---
  useEffect(() => {
    let isMounted = true;
    const loadAlbum = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetchMyAlbum({ page: currentPage, size: pageSize });
        if (!isMounted) return;

        const items = Array.isArray(response?.data?.results) ? response.data.results : [];
        const count = response?.data?.totalCount || 0;

        setPhotos(items);
        setTotalCount(count);
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage("앨범 데이터를 불러오는 데 실패했습니다.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadAlbum();
    return () => { isMounted = false; };
  }, [currentPage]);

  // --- 월별 그룹화 로직 (useMemo로 최적화) ---
  const groupedPhotos = useMemo(() => {
    const groups: Record<string, AlbumItem[]> = {};
    
    // 1. 최신순 정렬
    const sortedPhotos = [...photos].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // 2. 월별 그룹핑
    sortedPhotos.forEach(photo => {
      const monthKey = getMonthKey(photo.createdAt);
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(photo);
    });

    return groups;
  }, [photos]);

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
      {/* 배경 장식 (기존 유지) */}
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
            <div className="animate-pulse text-sky-500 font-medium tracking-widest">앨범을 불러오는 중...</div>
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
            <div className="space-y-20">
              {Object.entries(groupedPhotos).map(([month, monthPhotos]) => (
                <section key={month} className="space-y-8">
                  <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-light text-gray-500 tracking-tighter">
                      <span className="text-sky-600 font-bold">{month.split('.')[0]}</span>.{month.split('.')[1]}
                    </h2>
                    <div className="h-px flex-1 bg-sky-200/40" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                    {monthPhotos.map((photo, index) => (
                      <motion.article
                        key={photo.resultId}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * index }}
                        className="group relative aspect-4/3 w-full rounded-[2.5rem] overflow-hidden bg-white/80 backdrop-blur-md shadow-xl shadow-sky-900/5 hover:shadow-2xl hover:shadow-sky-400/30 transition-all duration-500 hover:-translate-y-2 border border-white"
                      >
                        <div className="h-full w-full overflow-hidden relative bg-slate-100">
                          {photo.finalImageUrl ? (
                            <img
                              src={photo.finalImageUrl}
                              alt={`Result ${photo.resultId}`}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">이미지 없음</div>
                          )}
                          <div className="absolute inset-0 bg-linear-to-t from-sky-950/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 flex flex-col gap-2">
                            <div className="flex items-center gap-2 text-white/90">
                              <Calendar size={14} className="text-sky-300" />
                              <span className="text-[10px] font-bold tracking-widest uppercase opacity-80">Captured Date</span>
                            </div>
                            <div className="flex items-center justify-between">
                              {/* 시간(formatTime) 대신 날짜(formatDate) 사용 */}
                              <h3 className="text-lg md:text-xl font-medium text-white tracking-tight">{formatDate(photo.createdAt)}</h3>
                              <div className="flex gap-2">
                                {photo.finalImageUrl && (
                                  <button onClick={() => handleDownload(photo.finalImageUrl!, `re-meet-${photo.resultId}.jpg`)} className="w-10 h-10 rounded-2xl bg-white/20 hover:bg-white text-sky-600 backdrop-blur-md flex items-center justify-center transition-all duration-300">
                                    <Download size={18} />
                                  </button>
                                )}
                                {photo.timelapseUrl && (
                                  <button onClick={() => setTimelapseUrl(photo.timelapseUrl)} className="w-10 h-10 rounded-2xl bg-sky-500/80 hover:bg-sky-400 backdrop-blur-md text-white flex items-center justify-center transition-all duration-300 shadow-lg shadow-sky-500/20 border border-white/30">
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
                </section>
              ))}
            </div>

            {/* 페이지네이션 UI - 화이트 & 블루 디자인 적용 */}
            <div className="mt-24 flex justify-center items-center gap-3">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-3 rounded-2xl bg-white border border-sky-100 text-sky-400 hover:text-sky-600 hover:bg-sky-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                <ChevronLeft size={20} />
              </button>

              <div className="flex items-center gap-2">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-11 h-11 rounded-2xl font-bold text-xs transition-all duration-500 ${
                      currentPage === i + 1 
                      ? "bg-sky-500 text-white shadow-xl shadow-sky-200 scale-110" 
                      : "bg-white/80 backdrop-blur-md text-sky-400 hover:text-sky-600 hover:bg-white border border-white shadow-sm"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-3 rounded-2xl bg-white border border-sky-100 text-sky-400 hover:text-sky-600 hover:bg-sky-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </>
        )}
      </main>

      {/* 타임랩스 모달 (기존 디자인 유지 및 보정) */}
      <AnimatePresence>
        {timelapseUrl && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-sky-950/30 backdrop-blur-xl" onClick={() => setTimelapseUrl(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-4xl bg-white/90 rounded-[3rem] overflow-hidden shadow-2xl border border-white p-2" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setTimelapseUrl(null)} className="absolute right-6 top-6 z-10 p-2 bg-white/80 hover:bg-sky-500 hover:text-white rounded-full transition-all text-sky-600 shadow-sm backdrop-blur-md">
                <X size={24} />
              </button>
              <div className="w-full h-full rounded-[2.5rem] overflow-hidden bg-slate-900 aspect-video">
                <video src={timelapseUrl} controls autoPlay className="w-full h-full" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 py-12 text-center text-[10px] font-bold uppercase tracking-[0.4em] text-sky-400/60">
        © 2026 re:meet studio. all memories reserved.
      </footer>
    </div>
  );
}