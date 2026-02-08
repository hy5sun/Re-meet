import { useState, useRef, useCallback } from "react";
import { Music, Upload, XCircle, Mic, CheckCircle, Loader2, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion"; // [Motion] 추가
import Button from "@/components/common/Button";
import StepIndicator from "@/components/common/StepIndicator";
import AudioWaveform from "@/components/common/AudioWaveform";
import { useAvatarStore } from "@/stores/avatarStore";
import { cropAudio } from "@/utils/audio";

const AudioUploadPage = () => {
  const { audioUrl, audioFile, audioName, setAudio, setStepCompleted } = useAvatarStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const trimRangeRef = useRef<{ start: number; end: number } | null>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("audio/")) {
      const url = URL.createObjectURL(file);
      setAudio(url, file, file.name);
      trimRangeRef.current = null;
      setStepCompleted(1, true);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("audio/")) {
      const url = URL.createObjectURL(file);
      setAudio(url, file, file.name);
      trimRangeRef.current = null;
      setStepCompleted(1, true);
    }
  };

  const handleRemove = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudio(null, null, null);
    trimRangeRef.current = null;
    setStepCompleted(1, false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRegionChange = useCallback((start: number, end: number) => {
    if (end > start) {
      trimRangeRef.current = { start, end };
    }
  }, []);

  const handleNext = useCallback(async () => {
    if (!audioFile) {
      if (window.confirm("파일을 업로드하지 않고 건너뛰시겠습니까?")) {
      setStepCompleted(1, true); // 단계 완료 처리 (필요 시)
      navigate("/AIgenerate/survey");
    }
    return;
  }
    setIsProcessing(true);
    try {
      const currentTrimRange = trimRangeRef.current;
      if (currentTrimRange && currentTrimRange.end > currentTrimRange.start) {
        const croppedBlob = await cropAudio(audioFile, currentTrimRange.start, currentTrimRange.end);
        const croppedFile = new File([croppedBlob], `trimmed_${audioFile.name}`, {
          type: "audio/wav",
          lastModified: Date.now(),
        });
        const croppedUrl = URL.createObjectURL(croppedFile);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudio(croppedUrl, croppedFile, croppedFile.name);
      }
      setStepCompleted(1, true);
      await new Promise(resolve => setTimeout(resolve, 150));
      navigate("/AIgenerate/survey");
    } catch (error) {
      console.error(error);
      alert("오디오 편집 중 오류가 발생했습니다.");
    } finally {
      setIsProcessing(false);
    }
  }, [audioFile, navigate, setAudio, setStepCompleted, audioUrl]);

  const move = (path: string) => {
    navigate(path);
  };

  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />

      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-4 py-5 md:px-10 md:py-8">
        <div className="w-8" />
        <StepIndicator type="create" steps={[]} currentStep={0} />
        <button
          type="button"
          onClick={() => move("/")}
          className="text-xl font-medium tracking-tighter text-slate-900"
        >
          Re:meet
        </button>
      </nav>

      <header className="relative z-10 flex items-center justify-between px-6 py-3 shrink-0">
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-start p-[1rem] w-full max-w-[80rem] mx-auto h-full min-h-0">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="shrink-0 mb-[0.75rem] text-center"
        >
          <span className="mt-16 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1"></span>
          <p className="text-slate-500 text-[1rem] font-bold font-light tracking-wide">
            동반자의 목소리가 담긴 음성 파일을 업로드해주세요
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="w-full flex-1 min-h-0 max-h-[75vh] max-w-[64rem] bg-white/90 backdrop-blur-2xl rounded-[2rem] p-[1.5rem] shadow-2xl shadow-sky-900/5 border-2 border-white flex flex-col md:flex-row gap-[1.5rem]"
        >
          
          {/* 왼쪽: 업로드 영역 */}
          <div className="flex-1 flex flex-col min-h-0 relative">
            <div
              className={`flex-1 rounded-[1.25rem] border-2 border-dashed flex flex-col items-center justify-center transition-all relative overflow-hidden ${
                isDragging 
                  ? "border-sky-400 bg-sky-50" 
                  : "border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-white"
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <AnimatePresence mode="wait">
                {audioUrl ? (
                  <motion.div 
                    key="uploaded"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 bg-white flex flex-col items-center justify-center p-[1.5rem] z-10"
                  >
                    <div className="w-[4rem] h-[4rem] bg-white rounded-full flex items-center justify-center shadow-lg text-sky-500 border border-sky-100 mb-[1rem]">
                      <Music className="w-[1.75rem] h-[1.75rem]" />
                    </div>
                    <p className="font-bold text-[0.75rem] text-slate-700 truncate w-4/5 text-center mb-[1rem]">{audioName}</p>
                    <button 
                      onClick={handleRemove} 
                      className="absolute top-[1rem] right-[1rem] bg-white text-slate-400 p-[0.375rem] rounded-full hover:bg-rose-50 hover:text-rose-500 transition-colors shadow-md border border-slate-100"
                    >
                      <XCircle className="w-[1.25rem] h-[1.25rem]" />
                    </button>
                    <button onClick={handleRemove} className="px-[1rem] py-[0.5rem] bg-slate-50 border border-slate-200 rounded-full text-slate-500 hover:text-red-500 transition-colors text-[0.625rem] font-bold">
                      다른 파일 선택하기
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center"
                  >
                    <div className="mb-[0.5rem] p-[0.75rem] bg-white rounded-full text-sky-500 shadow-sm border border-sky-100">
                      <Music className="w-[1.5rem] h-[1.5rem]" />
                    </div>
                    <p className="text-slate-600 font-medium text-[0.75rem] mb-[0.5rem]">음성 파일 드래그 또는 클릭</p>
                    <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="text-[0.625rem] py-[0.375rem] px-[0.75rem] bg-slate-800 text-white shadow-lg">
                      파일 찾기
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              <input type="file" ref={fileInputRef} className="hidden" accept="audio/*" onChange={handleFileChange} />
            </div>
          </div>

          {/* 오른쪽: 음성 편집 */}
          <div className="flex-1 flex flex-col justify-between gap-[1rem] min-h-0">
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col gap-[0.5rem] flex-1 min-h-0"
            >
                <div className="flex items-center gap-[0.5rem]">
                    <Mic className="w-[1rem] h-[1rem] text-sky-600" />
                    <span className="text-[0.625rem] font-bold uppercase tracking-widest text-slate-500">Audio Editing</span>
                </div>
                <div className={`rounded-[1rem] border transition-all p-[0.5rem] flex-1 flex items-center justify-center min-h-[6rem] ${
                  audioUrl 
                    ? "bg-white border-slate-100 shadow-none" 
                    : "bg-slate-50 border-slate-200 shadow-inner"
                }`}>
                    {audioUrl ? (
                        <AudioWaveform url={audioUrl} onRegionChange={handleRegionChange} />
                    ) : (
                        <div className="text-slate-400 text-[0.625rem] font-light text-center leading-relaxed">
                            파일을 업로드하면<br/>오디오 편집 도구가 나타납니다.
                        </div>
                    )}
                </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="p-[0.75rem] bg-emerald-50/80 rounded-[1.25rem] border border-emerald-100 shrink-0"
            >
                <div className="flex items-center gap-[0.375rem] mb-[0.375rem] text-emerald-700 font-bold text-[0.75rem]">
                  <CheckCircle className="w-[0.875rem] h-[0.875rem]" /> Good Audio
                </div>
                <ul className="text-[0.625rem] text-slate-600 list-disc list-inside space-y-[0.25rem] leading-relaxed">
                    <li className="font-semibold text-emerald-600">10초 ~ 2분 이내의 파일을 권장합니다.</li>
                    <li>주변 소음이 적고 선명한 파일</li>
                </ul>
            </motion.div>

            {/* 버튼 영역 */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-[0.25rem] pt-[1rem] border-t border-slate-100 shrink-0"
            >
              <div className="flex gap-[0.5rem] w-full items-center">
                
                <div className="flex-[1.2] flex justify-start">
                  <button 
                    className="text-slate-400 underline hover:text-sky-600 text-[0.625rem] font-medium transition-colors whitespace-nowrap"
                    onClick={() => navigate("/AIgenerate/survey")}
                  >
                    음성이 필요 없나요? 건너뛰기
                  </button>
                </div>
                
                <div className="flex-[2] flex gap-[0.5rem]">
                  <Button 
                    variant="secondary" 
                    className="flex-1 py-[0.75rem] rounded-[0.75rem] bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 text-[0.625rem] font-bold shadow-sm flex items-center justify-center gap-1"
                    onClick={() => navigate("/AIgenerate/upload/image")}
                  >
                    <ChevronLeft className="w-[0.75rem] h-[0.75rem]" /> 이전으로
                  </Button>
                  
                  <Button
                    onClick={handleNext}
                    // disabled 속성을 제거하여 항상 클릭 가능하게 합니다.
                    className={`flex-1 h-14 rounded-2xl font-bold text-lg transition-all shadow-lg ${
                      audioFile 
                        ? "bg-sky-400 hover:bg-sky-600 text-white shadow-sky-200" // 파일 있음 (강조)
                        : "bg-sky-400 hover:bg-sky-600 text-slate-600 shadow-slate-100" // 파일 없음 (건너뛰기)
                    }`}
                  >
                    {/* 파일 여부에 따른 텍스트 분기 */}
                    {audioFile ? "다음으로" : "건너뛰기"}
                  </Button>
                </div>

              </div>
            </motion.div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default AudioUploadPage;