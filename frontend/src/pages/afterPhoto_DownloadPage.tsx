import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Home, Film, Image as ImageIcon, Grid, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '@/components/common/Button';
import { useSessionStore } from '@/stores/useSessionStore';
import { getShootResult, type RoomShootResult, type ShootResultItem } from '@/api/roomService';

const ResultPage = () => {
  const navigate = useNavigate();
  const { roomCode } = useSessionStore();

  const [resultData, setResultData] = useState<RoomShootResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 뷰어 모드 상태 (photo | video)
  const [viewMode, setViewMode] = useState<'photo' | 'video'>('photo');
  // 선택된 참가자 인덱스
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!roomCode) {
      setError("방 정보가 없습니다.");
      setIsLoading(false);
      return;
    }

    const fetchResult = async () => {
      try {
        const data = await getShootResult(roomCode);
        setResultData(data);
        setError(null);
      } catch (err) {
        console.error("결과물 조회 실패:", err);
        setError("결과물을 불러오는데 실패했습니다.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchResult();
  }, [roomCode]);

  const selectedParticipant: ShootResultItem | null =
    resultData?.participants?.[selectedIdx] ?? null;

  const handleDownload = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-white overflow-hidden font-sans flex flex-col">

      {/* Background Effects */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />

      <motion.div
        animate={{ opacity: [0.4, 0.6, 0.4] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div className="absolute top-[-20%] left-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-900/30 blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-indigo-900/20 blur-[100px]" />
      </motion.div>

      {/* Header */}
      <header className="relative z-10 w-full px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight text-white/90">
          Result
        </h1>
        <button
          onClick={() => navigate('/')}
          className="p-2 rounded-full hover:bg-white/10 transition-colors text-slate-300 hover:text-white"
        >
          <Home className="w-6 h-6" />
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center gap-10 p-6 max-w-6xl mx-auto w-full">

        {isLoading ? (
          <div className="flex items-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
            결과물을 불러오는 중...
          </div>
        ) : error ? (
          <div className="text-center space-y-4">
            <p className="text-red-400">{error}</p>
            <Button variant="ghost" className="border border-slate-700 text-slate-300" onClick={() => navigate('/')}>
              <Home className="w-4 h-4 mr-2" /> 홈으로
            </Button>
          </div>
        ) : (
          <>
            {/* Left: Media Preview Area */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 w-full max-w-md flex flex-col gap-4"
            >
              {/* 뷰어 탭 */}
              <div className="flex bg-slate-900/50 p-1 rounded-xl backdrop-blur-md border border-white/10 self-center md:self-start">
                <button
                  onClick={() => setViewMode('photo')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'photo'
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ImageIcon size={16} /> 사진 보기
                </button>
                <button
                  onClick={() => setViewMode('video')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'video'
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Film size={16} /> 영상 보기
                </button>
              </div>

              {/* 참가자 선택 탭 (2명 이상일 때) */}
              {resultData && resultData.participants.length > 1 && viewMode === 'photo' && (
                <div className="flex gap-2 flex-wrap">
                  {resultData.participants.map((p, idx) => (
                    <button
                      key={p.resultId}
                      onClick={() => setSelectedIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        selectedIdx === idx
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                      }`}
                    >
                      참가자 {idx + 1}
                    </button>
                  ))}
                </div>
              )}

              {/* 미디어 프레임 */}
              <div className="relative aspect-3/4 w-full bg-white p-3 pb-12 rounded-sm shadow-2xl shadow-black/50 rotate-1 transition-transform hover:rotate-0 duration-500">
                <div className="w-full h-full bg-slate-100 overflow-hidden relative">
                  {viewMode === 'photo' ? (
                    selectedParticipant?.finalImageUrl ? (
                      <img
                        src={selectedParticipant.finalImageUrl}
                        alt="Result"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <p className="text-sm">아직 업로드된 사진이 없습니다.</p>
                      </div>
                    )
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-500">
                      {resultData?.timelapseUrl ? (
                        <video src={resultData.timelapseUrl} controls className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-4">
                          <Film className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">영상이 없습니다.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="absolute bottom-3 left-0 w-full text-center">
                   <p className="font-handwriting text-slate-400 text-sm font-semibold tracking-widest opacity-60 font-serif italic">
                     Re:meet moment
                   </p>
                </div>
              </div>
            </motion.div>

            {/* Right: Action Buttons */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex-1 w-full max-w-sm flex flex-col gap-8"
            >
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-white">촬영이 완료되었습니다!</h2>
                <p className="text-slate-400 font-light">
                  소중한 순간을 저장하거나 앨범에 보관해보세요.
                  {resultData && resultData.participants.length > 0 && (
                    <>
                      <br/>
                      <span className="text-sky-400">
                        총 {resultData.participants.length}명의 결과물이 있습니다.
                      </span>
                    </>
                  )}
                </p>
              </div>

              {/* 다운로드 버튼 */}
              <div className="flex flex-col gap-3">
                <Button
                  className="h-14 bg-sky-500 hover:bg-sky-400 text-white border-none shadow-lg shadow-sky-900/20 text-lg"
                  onClick={() => {
                    if (selectedParticipant?.finalImageUrl) {
                      handleDownload(
                        selectedParticipant.finalImageUrl,
                        `photo-${selectedParticipant.resultId}.jpg`,
                      );
                    }
                  }}
                  disabled={!selectedParticipant?.finalImageUrl}
                >
                  <Download className="w-5 h-5 mr-2" />
                  사진 다운로드
                </Button>

                <Button
                  variant="outline"
                  className="h-14 border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:border-slate-500 hover:text-white transition-all text-lg"
                  onClick={() => {
                    if (resultData?.timelapseUrl) {
                      handleDownload(
                        resultData.timelapseUrl,
                        `timelapse-${resultData.roomId}.mp4`,
                      );
                    }
                  }}
                  disabled={!resultData?.timelapseUrl}
                >
                  <Film className="w-5 h-5 mr-2" />
                  타임랩스 영상 저장
                </Button>
              </div>

              <div className="h-px w-full bg-slate-800/50" />

              {/* 네비게이션 */}
              <div className="flex gap-3">
                <Button
                  fullWidth
                  variant="ghost"
                  className="border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                  onClick={() => navigate('/album')}
                >
                  <Grid className="w-4 h-4 mr-2" />
                  앨범으로
                </Button>
                <Button
                  fullWidth
                  variant="ghost"
                  className="border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                  onClick={() => navigate('/')}
                >
                  <Home className="w-4 h-4 mr-2" />
                  홈으로
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
};

export default ResultPage;
