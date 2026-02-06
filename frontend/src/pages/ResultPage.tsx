import { useState, useEffect, useRef } from "react";
import { User, Loader2, ListChecks, ChevronLeft, Sparkles, Play, Pause } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion"; // [Motion] 추가

import Button from "@/components/common/Button";
import StepIndicator from "@/components/common/StepIndicator";
import { useAvatarStore } from "@/stores/avatarStore";
import { createAvatar } from "@/api/avatarService";
import type { AvatarRequest } from "@/types/avatar";

const ResultPage = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const { 
    photoUrl, photoFile, 
    audioUrl, audioFile, audioName, 
    questions, apiAnswers, profile,
    returnPath,
    setStepCompleted,
    resetAvatarData,
  } = useAvatarStore();

  const answers = Object.values(apiAnswers);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const togglePlay = () => {
    if (!audioUrl) return;
    
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const getAnswerDisplay = (questionId: string) => {
    const answer = apiAnswers[questionId];
    if (!answer) return "답변 없음";
    const question = questions.find(q => q.questionId === questionId);
    if (answer.selectedOptionId) {
      const option = question?.options?.find(o => o.optionId === answer.selectedOptionId);
      return option?.content || "알 수 없음";
    }
    return answer.customText || "입력 내용 없음";
  };

  const handleSubmit = async () => {
    if (!photoFile || questions.length === 0) {
      alert("필수 데이터가 부족합니다. 처음부터 다시 진행해주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("image", photoFile);
      if(audioFile) formData.append("voice", audioFile);
      
      const personaData: AvatarRequest = {
        avatarInfo: { 
          name: profile.characterName,
          description: profile.characterDescription,
          memberRole: profile.memberRole,
          avatarRole: profile.avatarRole,
          dead: profile.dead,
        },
        answers: answers.map(ans => ({
          questionId: ans.questionId,
          optionId: ans.selectedOptionId,
          subjectiveContent: ans.customText
        }))
      };

      formData.append("persona", new Blob([JSON.stringify(personaData)], { type: "application/json" }));
      await createAvatar(formData);
      setStepCompleted(2, true); 
      alert("나만의 AI 동반자가 생성되었습니다!");
      resetAvatarData();
      navigate(returnPath || "/"); 
    } catch (error) {
      console.error("생성 실패:", error);
      alert("AI 동반자 생성 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const move = (path: string) => {
    navigate(path);
  };

  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
      {/* 배경 노이즈 */}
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

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-[1rem] w-full max-w-[80rem] mx-auto h-full min-h-0">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="shrink-0 mb-[1rem] text-center"
        >
          <span className="mt-16 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1">Step 03</span>
          <p className="text-slate-500 text-[0.75rem] font-light tracking-wide">AI 동반자 생성을 위해 최종 정보를 확인해주세요</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full flex-1 min-h-0 max-h-[75vh] max-w-[62rem] bg-white/95 backdrop-blur-2xl rounded-[2.5rem] p-[2rem] shadow-2xl shadow-sky-900/5 border-2 border-white flex flex-col relative overflow-hidden"
        >
          
          <div className="flex-1 min-h-0 pb-[5rem]">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-[2.5rem] h-full items-stretch">
              
              {/* 왼쪽 영역: 이미지 + 오디오 */}
              <div className="flex flex-col gap-[1rem] h-full min-h-0">
                {/* 이미지 홀더 */}
                <div className="flex-1 bg-slate-50 rounded-[2rem] overflow-hidden border border-slate-100 relative shadow-inner p-2">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Profile" className="absolute inset-0 w-full h-full object-contain p-2" />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300">
                      <User className="w-12 h-12 mb-2" />
                      <span className="text-[0.75rem]">이미지 없음</span>
                    </div>
                  )}
                </div>
                
                {/* 커스텀 오디오 플레이어 */}
                <div className="h-[4.5rem] bg-white rounded-[1.25rem] border border-slate-100 p-[0.75rem] flex items-center gap-[0.75rem] shadow-sm shrink-0">
                  <button 
                    onClick={togglePlay}
                    disabled={!audioUrl} // 오디오 없으면 버튼 비활성화
                    className={`w-[3rem] h-[3rem] rounded-full flex items-center justify-center shadow-md transition-all shrink-0 
                      ${audioUrl 
                        ? "bg-sky-500 text-white shadow-sky-500/30 hover:bg-sky-600 active:scale-95" 
                        : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                      }`}
                  >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-[0.625rem] font-bold text-sky-500 uppercase tracking-widest mb-0.5">Voice Data</p>
                    {/* 오디오 파일 유무에 따른 텍스트 표시 */}
                    <p className={`text-[0.8125rem] font-semibold truncate ${audioUrl ? "text-slate-700" : "text-slate-400"}`}>
                      {audioUrl ? (audioName || "voice_data.wav") : "등록된 음성파일이 없습니다"}
                    </p>
                  </div>
                  {audioUrl && <audio ref={audioRef} src={audioUrl} onEnded={() => setIsPlaying(false)} className="hidden" />}
                </div>
              </div>

              {/* 오른쪽 영역: 프로필 + 설문 데이터 */}
              <div className="flex flex-col gap-[1.5rem] h-full min-h-0">
                <div className="shrink-0 space-y-[1rem]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-[1rem]">
                    <div className="min-w-0">
                      <span className="text-[0.625rem] font-bold text-sky-500 uppercase tracking-widest block mb-1">Name</span>
                      <h2 className="text-[1.75rem] font-bold text-slate-800 leading-none truncate pr-4">{profile?.characterName || "-"}</h2>
                    </div>
                  </div>

                  <div className="bg-slate-50/50 p-[1.25rem] rounded-[1.5rem] border border-slate-100/80">
                    <p className="text-[0.875rem] text-slate-600 leading-relaxed font-medium italic mb-[1rem]">"{profile?.characterDescription || "설명이 없습니다."}"</p>
                    <div className="flex gap-[0.5rem] text-[0.75rem]">
                      <span className="px-[0.75rem] py-[0.25rem] bg-white rounded-lg border border-slate-200 text-slate-500">본인: <strong className="text-sky-600">{profile.memberRole}</strong></span>
                      <span className="px-[0.75rem] py-[0.25rem] bg-white rounded-lg border border-slate-200 text-slate-500">동반자: <strong className="text-sky-600">{profile.avatarRole}</strong></span>
                    </div>
                  </div>
                </div>

                {/* 상세 설문 데이터 */}
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <h3 className="text-[0.8125rem] font-bold text-slate-800 flex items-center gap-[0.5rem] mb-[0.75rem] shrink-0">
                    <ListChecks size={16} className="text-sky-500" /> 상세 설문 데이터
                  </h3>
                  <div className="flex-1 overflow-y-auto custom-scrollbar bg-white rounded-[1.5rem] border border-slate-100 shadow-inner p-[1.25rem] space-y-[1rem]">
                    {questions.map((q, idx) => (
                      <div key={q.questionId} className="border-b border-slate-50 pb-[0.75rem] last:border-0 last:pb-0">
                        <p className="text-[0.6875rem] font-bold text-slate-400 mb-1 uppercase tracking-tighter">Q{idx + 1}. {q.title}</p>
                        <p className="text-[0.875rem] font-semibold text-slate-700 pl-[0.75rem] border-l-2 border-sky-200">{getAnswerDisplay(q.questionId)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* 하단 버튼 영역 */}
          <div className="absolute bottom-0 left-0 right-0 p-[2rem] bg-linear-to-t from-white via-white/95 to-transparent flex justify-center items-end z-20">
            <div className="w-full flex gap-[1rem]">
              <Button variant="secondary" className="flex-1 h-[3.5rem] rounded-[1.25rem] bg-white border-slate-200 text-slate-600" onClick={() => navigate(-1)} disabled={isSubmitting}>
                <ChevronLeft size={18} className="mr-2" /> 이전으로
              </Button>
              <Button variant="primary" className="flex-[2] h-[3.5rem] rounded-[1.25rem] shadow-xl shadow-sky-500/20 text-[1rem]" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="w-[1.125rem] h-[1.125rem] animate-spin mr-2" /> 생성 중...</> : <><Sparkles size={18} className="mr-2" /> AI 동반자 생성하기</>}
              </Button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default ResultPage;