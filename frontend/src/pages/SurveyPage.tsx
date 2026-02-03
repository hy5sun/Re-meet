import { useState, useEffect } from "react";
import { Home, ChevronLeft, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAvatarStore } from "@/stores/avatarStore";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import Input from "@/components/common/Input";
import { getSurveyQuestions } from "@/api/avatarService";

const SurveyPage = () => {
  const navigate = useNavigate();

  const { 
    questions, setQuestions, 
    apiAnswers, setApiAnswer, 
    profile, setProfile,
    setStepCompleted 
  } = useAvatarStore();

  // 현재 페이지 (1,2,3: API / 4: Fixed)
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
    window.scrollTo(0, 0);
  }, []);

  // 스텝 변경 시 스크롤 상단 이동
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentSubStep]);

  // 페이지별 문항 분리 3/4/4
  const getCurrentPageQuestions = () => {
    if (questions.length === 0) return [];
    
    if (currentSubStep === 1) return questions.slice(0, 3);   // 1~3번 문항
    if (currentSubStep === 2) return questions.slice(3, 7);   // 4~7번 문항
    if (currentSubStep === 3) return questions.slice(7, 11);  // 8~11번 문항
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
    // 1~3페이지: API 데이터 검사
    if (currentSubStep <= 3) {
      const currentQuestions = getCurrentPageQuestions();
      return currentQuestions.every(q => {
      const isSubjective = q.options.length === 0; // 주관식 여부 확인
      if (isSubjective) return true; // 선택 영역
      const ans = apiAnswers[q.questionId]; // 필수 영역
      return ans !== undefined && ans.selectedOptionId !== null;
    });
    } 
    
    // 4페이지: 필수 영역(이름, 관계 입력, 생사여부) 체크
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

  const handleNext = () => {
    if (!isStepValid()) {
      alert("모든 필수 문항에 답해주세요!");
      return;
    }

    if (currentSubStep < 4) {
      setCurrentSubStep(prev => prev + 1);
    } else {
      setStepCompleted(2, true);
      navigate("/result");
    }
  };

  const handleBack = () => {
    if (currentSubStep > 1) {
      setCurrentSubStep(prev => prev - 1);
    } else {
      navigate("/upload/audio");
    }
  };

  // 동적 설문 섹션 (1~3페이지)
  const renderDynamicSection = () => {
    const currentQuestions = getCurrentPageQuestions();

    return currentQuestions.map((q) => {
      const myAnswer = apiAnswers[q.questionId];
      const isSubjective = q.options.length === 0;
      
      return (
        <SurveySection key={q.questionId} title={`${q.title}${q.options.length > 0 ? " *" : " (선택)"}`}>
          {!isSubjective ? (
            // 객관식 렌더링
            q.options.map((opt) => (
              <OptionButton
                key={opt.optionId}
                label={opt.content}
                selected={myAnswer?.selectedOptionId === opt.optionId}
                onClick={() => handleAnswer(q.questionId, opt.optionId, null)}
              />
            ))
          ) : (
            // 주관식 렌더링
            <Input 
              placeholder="내용을 입력해주세요"
              value={myAnswer?.customText || ""}
              onChange={(e) => handleAnswer(q.questionId, null, e.target.value)}
            />
          )}
        </SurveySection>
      );
    });
  };

  // 고정 프로필 섹션 (4페이지)
  const renderFixedSection = () => (
    <>
      <SurveySection title="AI 동반자의 기본 정보 *">
        <div className="w-full space-y-4 text-left">
          <div>
            <label className="text-sm font-bold text-zinc-900 mb-1 block">이름</label>
            <Input
              placeholder="예: 우리 할머니"
              value={profile.characterName}
              onChange={(e) => setProfile({ characterName: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-bold text-zinc-900 mb-1 block">설명</label>
            <Input
              placeholder="예: 언제나 내 편인 따뜻한 분"
              value={profile.characterDescription}
              onChange={(e) => setProfile({ characterDescription: e.target.value })}
            />
          </div>
        </div>
      </SurveySection>

      <SurveySection title="서로의 관계를 알려주세요 *">
        <div className="w-full space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-zinc-900 font-medium shrink-0 w-16">나는</span>
            <Input
              placeholder="예: 손녀"
              value={profile.memberRole}
              onChange={(e) => setProfile({ memberRole: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-zinc-900 font-medium shrink-0 w-16">상대는</span>
            <Input
              placeholder="예: 할머니"
              value={profile.avatarRole}
              onChange={(e) => setProfile({ avatarRole: e.target.value })}
            />
          </div>
        </div>
      </SurveySection>

      <SurveySection title="현재 곁에 계시지 않은 분인가요? *">
        <div className="flex gap-3">
          <div
            onClick={() => setProfile({ dead: true })}
            className={`flex-1 p-4 rounded-xl border-2 cursor-pointer transition-all text-center font-bold ${
              profile.dead ? "border-blue-500 bg-blue-50 text-blue-600" : "border-zinc-200 text-zinc-500"
            }`}
          >
            네, 그렇습니다
          </div>
          <div
            onClick={() => setProfile({ dead: false })}
            className={`flex-1 p-4 rounded-xl border-2 cursor-pointer transition-all text-center font-bold ${
              !profile.dead ? "border-blue-500 bg-blue-50 text-blue-600" : "border-zinc-200 text-zinc-500"
            }`}
          >
            아니요, 계십니다
          </div>
        </div>
      </SurveySection>
    </>
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <IconButton onClick={handleBack} className="hover:bg-transparent">
          <ChevronLeft className="w-6 h-6 text-zinc-500 hover:text-white transition-colors" />
        </IconButton>
        <StepIndicator steps={["업로드", "설문", "결과 확인"]} currentStep={1} />
        <IconButton onClick={() => navigate("/")}><Home className="w-6 h-6" /></IconButton>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 flex flex-col items-center justify-start pt-12 pb-32 p-6 w-full max-w-2xl mx-auto overflow-y-auto">
        <h1 className="text-3xl font-bold mb-12 text-center">
          {currentSubStep === 4 && "AI 동반자의 정보를 입력해주세요"}
        </h1>

        <div className="w-full space-y-12">
          {currentSubStep <= 3 ? renderDynamicSection() : renderFixedSection()}
        </div>

        {/* 하단 버튼 */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-linear-to-t from-zinc-950 to-transparent flex justify-center pointer-events-none">
          <div className="w-full max-w-sm flex flex-row items-center justify-center gap-4 pointer-events-auto">
            <Button 
              variant="secondary" 
              className="flex-1 bg-white text-zinc-900" 
              onClick={handleBack}
            >
              이전으로
            </Button>
            
            <Button 
              variant="primary" 
              className={`flex-1 ${!isStepValid() ? "opacity-50" : ""}`}
              onClick={handleNext}
            >
              {currentSubStep === 4 ? "다음으로" : "다음으로"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};


const SurveySection = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <section className="w-full space-y-4 text-center">
    <h3 className="text-xl font-bold text-zinc-100">{title}</h3>
    <div className="w-full bg-white rounded-3xl p-6 shadow-xl space-y-3 text-zinc-900">
      {children}
    </div>
  </section>
);

const OptionButton = ({ 
  selected, onClick, label, etcValue, onEtcChange 
}: { 
  selected: boolean; 
  onClick: () => void; 
  label: string; 
  etcValue?: string; 
  onEtcChange?: (val: string) => void;
}) => {
  return (
    <div className="w-full space-y-3">
      <div
        onClick={onClick}
        className={`w-full flex items-center gap-3 p-4 rounded-full border-2 transition-all cursor-pointer ${
          selected 
            ? "border-blue-500 bg-blue-500 text-white" 
            : "border-zinc-100 bg-zinc-50 text-zinc-900 hover:border-zinc-200"
        }`}
      >
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? "border-white" : "border-zinc-300"}`}>
          {selected && <div className="w-2.5 h-2.5 bg-white rounded-full" />}
        </div>
        
        <span className="font-medium text-left flex-1">{label}</span>
        
        {selected && onEtcChange && (
          <div className="flex-2 ml-2 relative" onClick={(e) => e.stopPropagation()}>
            <input 
              type="text"
              className="w-full bg-white text-zinc-900 rounded-lg px-3 py-1 text-sm outline-none border border-zinc-200"
              placeholder="직접 입력"
              value={etcValue || ""}
              onChange={(e) => onEtcChange(e.target.value)}
              autoFocus
            />
            {etcValue && (
              <X 
                className="absolute right-2 top-1.5 w-3.5 h-3.5 text-zinc-400 cursor-pointer" 
                onClick={() => onEtcChange("")} 
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SurveyPage;