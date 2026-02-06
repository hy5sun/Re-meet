import { useState, useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAvatarStore } from "@/stores/avatarStore";
import Button from "@/components/common/Button";
import StepIndicator from "@/components/common/StepIndicator";
import Input from "@/components/common/Input";
import { getSurveyQuestions } from "@/api/avatarService";

const SurveyPage = () => {
  const navigate = useNavigate();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const { 
    questions, setQuestions, 
    apiAnswers, setApiAnswer, 
    profile, setProfile,
    setStepCompleted 
  } = useAvatarStore();

  const [currentSubStep, setCurrentSubStep] = useState(1); 
  
  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const data = await getSurveyQuestions();
        setQuestions(data);
      } catch (error) {
        console.error("설문 문항 로드 실패:", error);
        alert("설문 문항을 불러오는데 실패했습니다.");
      }
    };
    
    if (questions.length === 0) fetchQuestions();
  }, [questions.length, setQuestions]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }
  }, [currentSubStep]);

  const getCurrentPageQuestions = () => {
    if (questions.length === 0) return [];
    if (currentSubStep === 1) return questions.slice(0, 3);
    if (currentSubStep === 2) return questions.slice(3, 7);
    if (currentSubStep === 3) return questions.slice(7, 11);
    return [];
  };

  const handleAnswer = (qId: string, optionId: string | null, text: string | null) => {
    setApiAnswer(qId, { 
      questionId: qId, 
      selectedOptionId: optionId, 
      customText: text 
    });
  };

  const isStepValid = () => {
    if (currentSubStep <= 3) {
      const currentQuestions = getCurrentPageQuestions();
      return currentQuestions.every(q => {
        const isSubjective = q.options.length === 0;
        if (isSubjective) return true;
        const ans = apiAnswers[q.questionId];
        return ans !== undefined && ans.selectedOptionId !== null;
      });
    } 
    
    if (currentSubStep === 4) {
      return (
        profile.characterName.trim() !== "" &&
        profile.characterDescription.trim() !== "" &&
        profile.memberRole.trim() !== "" &&
        profile.avatarRole.trim() !== "" &&
        profile.dead !== null && profile.dead !== undefined
      );
    }
    return true;
  };

  const handleNext = async () => {
    if (!isStepValid()) {
      alert("모든 필수 문항에 답해주세요!");
      return;
    }
    if (currentSubStep < 4) {
      setCurrentSubStep(prev => prev + 1);
    } else {
      setStepCompleted(2, true);
      navigate("/AIgenerate/result");
    }
  };

  const handleBack = () => {
    if (currentSubStep > 1) {
      setCurrentSubStep(prev => prev - 1);
    } else {
      navigate("/AIgenerate/upload/audio");
    }
  };

  const move = (path: string) => {
    navigate(path);
  };

  return (
    <div className="h-screen bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />

      <nav className="fixed -top-1 z-90 flex w-full items-center justify-between px-[1rem] py-[1.25rem] md:px-[2.5rem] md:py-[2rem]">
        <div className="w-[2rem]" />
        <StepIndicator type="create" steps={[]} currentStep={0} />
        <button
          type="button"
          onClick={() => move("/")}
          className="text-[1.25rem] font-medium tracking-tighter text-slate-900"
        >
          Re:meet
        </button>
      </nav>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-[1rem] w-full max-w-[80rem] mx-auto h-full min-h-0">
        <motion.div 
          key={currentSubStep === 4 ? "guide-final" : "guide-survey"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="shrink-0 mb-[0.75rem] text-center"
        >
          <span className="mt-16 block text-[10px] font-bold uppercase tracking-[0.3em] text-sky-500 mb-1">Step 02</span>
          <p className="text-slate-500 text-[0.75rem] font-light tracking-wide">
            {currentSubStep === 4 ? "마지막으로 기본 정보를 입력해주세요" : "AI 동반자의 성격을 파악하기 위한 질문입니다"}
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full flex-1 min-h-0 max-h-[75vh] max-w-[48rem] bg-white/90 backdrop-blur-2xl rounded-[2rem] p-[2rem] shadow-2xl shadow-sky-900/5 border-2 border-white flex flex-col relative overflow-hidden"
        >
          <div 
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto custom-scrollbar px-[0.5rem] pb-[4rem]"
          >
             <AnimatePresence mode="wait">
               <motion.div
                 key={currentSubStep}
                 initial={{ opacity: 0, x: 5 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: -5 }}
                 transition={{ duration: 0.3 }}
                 className="space-y-[2.5rem]"
               >
                 {currentSubStep <= 3 ? (
                   getCurrentPageQuestions().map((q) => {
                     const myAnswer = apiAnswers[q.questionId];
                     const isSubjective = q.options.length === 0;
                     return (
                       <SurveySection key={q.questionId} title={`${q.title}${q.options.length > 0 ? " *" : " (선택)"}`}>
                         {!isSubjective ? (
                           <div className="flex flex-col gap-[0.75rem]">
                             {q.options.map((opt) => (
                               <OptionButton
                                 key={opt.optionId}
                                 label={opt.content}
                                 selected={myAnswer?.selectedOptionId === opt.optionId}
                                 onClick={() => handleAnswer(q.questionId, opt.optionId, null)}
                               />
                             ))}
                           </div>
                         ) : (
                           <textarea
                             className="w-full p-[1rem] rounded-[1rem] border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none text-slate-800 text-[0.875rem] resize-none transition-all"
                             rows={3}
                             placeholder="자유롭게 작성해주세요"
                             value={myAnswer?.customText || ""}
                             onChange={(e) => handleAnswer(q.questionId, null, e.target.value)}
                           />
                         )}
                       </SurveySection>
                     );
                   })
                 ) : (
                    <div className="space-y-[2rem]">
                      <SurveySection title="AI 동반자의 기본 정보 *">
                        <div className="space-y-[1rem]">
                          <div>
                            <label className="text-[0.75rem] font-bold text-slate-500 mb-[0.25rem] block">이름</label>
                            <Input
                              placeholder="예: 우리 할머니"
                              value={profile.characterName}
                              onChange={(e) => setProfile({ characterName: e.target.value })}
                              className="bg-slate-50 border-slate-200 focus:border-sky-500"
                            />
                          </div>
                          <div>
                            <label className="text-[0.75rem] font-bold text-slate-500 mb-[0.25rem] block">설명</label>
                            <Input
                              placeholder="예: 언제나 내 편인 따뜻한 분"
                              value={profile.characterDescription}
                              onChange={(e) => setProfile({ characterDescription: e.target.value })}
                              className="bg-slate-50 border-slate-200 focus:border-sky-500"
                            />
                          </div>
                        </div>
                      </SurveySection>

                      <SurveySection title="서로의 관계를 알려주세요 *">
                        <div className="space-y-[1rem]">
                          <div className="flex items-center gap-[0.75rem]">
                            <span className="text-slate-700 font-bold text-[0.875rem] shrink-0 w-[3rem]">나는</span>
                            <Input
                              placeholder="예: 손녀"
                              value={profile.memberRole}
                              onChange={(e) => setProfile({ memberRole: e.target.value })}
                              className="bg-slate-50 border-slate-200"
                            />
                          </div>
                          <div className="flex items-center gap-[0.75rem]">
                            <span className="text-slate-700 font-bold text-[0.875rem] shrink-0 w-[3rem]">상대는</span>
                            <Input
                              placeholder="예: 할머니"
                              value={profile.avatarRole}
                              onChange={(e) => setProfile({ avatarRole: e.target.value })}
                              className="bg-slate-50 border-slate-200"
                            />
                          </div>
                        </div>
                      </SurveySection>

                      <SurveySection title="돌아가신 분인가요? *">
                        <div className="flex gap-[0.75rem]">
                          <div
                            onClick={() => setProfile({ dead: true })}
                            className={`flex-1 p-[1rem] rounded-[1rem] border cursor-pointer transition-all text-center text-[0.875rem] font-bold ${
                              profile.dead === true 
                                ? "border-sky-500 bg-sky-50 text-sky-600 shadow-sm" 
                                : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
                            }`}
                          >
                            네, 그렇습니다
                          </div>
                          <div
                            onClick={() => setProfile({ dead: false })}
                            className={`flex-1 p-[1rem] rounded-[1rem] border cursor-pointer transition-all text-center text-[0.875rem] font-bold ${
                              profile.dead === false 
                                ? "border-sky-500 bg-sky-50 text-sky-600 shadow-sm" 
                                : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
                            }`}
                          >
                            아니요, 계십니다
                          </div>
                        </div>
                      </SurveySection>
                    </div>
                 )}
               </motion.div>
             </AnimatePresence>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-[1.5rem] bg-linear-to-t from-white via-white/90 to-transparent flex justify-center items-end">
            <div className="w-full flex gap-[0.75rem]">
              <Button 
                variant="secondary" 
                className="flex-[1] bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100" 
                onClick={handleBack}
              >
                <ChevronLeft className="w-[1rem] h-[1rem] mr-[0.25rem]" /> 이전으로
              </Button>
              
              <Button 
                variant="primary" 
                className={`flex-[2] shadow-sky-500/20 ${!isStepValid() ? "opacity-50" : ""}`}
                onClick={handleNext}
              >
                {currentSubStep === 4 ? "완료하기" : "다음 문항"}
              </Button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

// 하위 컴포넌트 (상대 단위 적용)
const SurveySection = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <section className="w-full space-y-[1rem]">
    <h3 className="text-[1.125rem] font-bold text-slate-800 border-l-[0.25rem] border-sky-400 pl-[0.75rem] leading-none">
      {title}
    </h3>
    <div className="w-full pl-[1rem]">
      {children}
    </div>
  </section>
);

const OptionButton = ({ selected, onClick, label }: { selected: boolean; onClick: () => void; label: string; }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-[0.75rem] p-[1rem] rounded-[1rem] border transition-all duration-200 text-left group ${
      selected 
        ? "border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-500/20" 
        : "border-slate-100 bg-white text-slate-600 hover:border-sky-200 hover:bg-sky-50/50"
    }`}
  >
    <div className={`w-[1.125rem] h-[1.125rem] rounded-full border-[0.125rem] flex items-center justify-center shrink-0 transition-colors ${
      selected ? "border-white" : "border-slate-300 group-hover:border-sky-300"
    }`}>
      {selected && <div className="w-[0.5rem] h-[0.5rem] bg-white rounded-full" />}
    </div>
    <span className="text-[0.875rem] font-medium leading-relaxed">{label}</span>
  </button>
);

export default SurveyPage;