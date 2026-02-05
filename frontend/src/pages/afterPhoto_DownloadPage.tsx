import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Home, Film, Image as ImageIcon, Grid } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '@/components/common/Button'; // 기존 버튼 컴포넌트 재사용

const ResultPage = () => {
  const navigate = useNavigate();

  // ------------------- 로직 (Mock Data) -------------------
  // 실제로는 API에서 받아온 이미지/영상 URL을 사용
  const [resultData] = useState({
    imageUrl: "https://images.unsplash.com/photo-1595064958866-2244243df085?q=80&w=2070&auto=format&fit=crop", // 더미 이미지
    videoUrl: "", // 영상이 있다면 URL, 없으면 null 처리
  });

  // 뷰어 모드 상태 (photo | video)
  const [viewMode, setViewMode] = useState<'photo' | 'video'>('photo');

  // 다운로드 핸들러 (나중에 실제 로직 구현)
  const handleDownload = (type: 'photo' | 'video') => {
    alert(`${type === 'photo' ? '사진' : '영상'} 다운로드를 시작합니다 (로직 미구현)`);
    // 실제 구현 시: 
    // const link = document.createElement('a');
    // link.href = url;
    // link.download = filename;
    // link.click();
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-white overflow-hidden font-sans flex flex-col">
      
      {/* ---------------- Background Effects (Dark Ver.) ---------------- */}
      {/* 노이즈 필터 (랜딩 페이지와 동일한 질감 유지) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />
      
      {/* 움직이는 배경 조명 (색상을 어둡고 깊게 조정) */}
      <motion.div
        animate={{ opacity: [0.4, 0.6, 0.4] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div className="absolute top-[-20%] left-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-900/30 blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-indigo-900/20 blur-[100px]" />
      </motion.div>


      {/* ---------------- Header (Minimal Dark) ---------------- */}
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


      {/* ---------------- Main Content ---------------- */}
      <main className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center gap-10 p-6 max-w-6xl mx-auto w-full">
        
        {/* Left: Media Preview Area */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex-1 w-full max-w-md flex flex-col gap-4"
        >
          {/* 뷰어 탭 (사진/영상 전환) */}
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

          {/* 미디어 프레임 (폴라로이드 느낌) */}
          <div className="relative aspect-3/4 w-full bg-white p-3 pb-12 rounded-sm shadow-2xl shadow-black/50 rotate-1 transition-transform hover:rotate-0 duration-500">
            <div className="w-full h-full bg-slate-100 overflow-hidden relative">
              {viewMode === 'photo' ? (
                <img 
                  src={resultData.imageUrl} 
                  alt="Result" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-500">
                  {/* 영상 플레이어 Placeholder */}
                  {resultData.videoUrl ? (
                    <video src={resultData.videoUrl} controls className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-4">
                      <Film className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">영상이 없습니다.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            {/* 폴라로이드 하단 텍스트 데코레이션 */}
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
              소중한 순간을 저장하거나 앨범에 보관해보세요.<br/>
              QR코드는 24시간 동안 유효합니다.
            </p>
          </div>

          {/* 버튼 그룹 1: 다운로드 & 공유 */}
          <div className="flex flex-col gap-3">
            <Button
              className="h-14 bg-sky-500 hover:bg-sky-400 text-white border-none shadow-lg shadow-sky-900/20 text-lg"
              onClick={() => handleDownload('photo')}
            >
              <Download className="w-5 h-5 mr-2" />
              사진 다운로드
            </Button>
            
            <Button
              variant="outline"
              className="h-14 border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:border-slate-500 hover:text-white transition-all text-lg"
              onClick={() => handleDownload('video')}
            >
              <Film className="w-5 h-5 mr-2" />
              타임랩스 영상 저장
            </Button>
          </div>

          {/* 구분선 */}
          <div className="h-px w-full bg-slate-800/50" />

          {/* 버튼 그룹 2: 네비게이션 */}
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
      </main>
    </div>
  );
};

export default ResultPage;