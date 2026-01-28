import { useState, useEffect } from "react";
import { Home, ChevronLeft, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/stores/uiStore";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import Input from "@/components/input";
import { SURVEY_QUESTIONS, type Question } from "@/constants/surveyData";

// ----------------------------------------------------------------------
// 1. 타입 정의 (Types)
// ----------------------------------------------------------------------

// API 답변 구조
interface ApiAnswer {
  questionId: number;
  selectedOptionId: number | null;
  customText: string;
}

// 프론트 관리 답변 구조 (4페이지용)
interface FixedSurveyData {
  characterName: string;
  characterDescription: string;
  relationship: string;
  relationshipDetail1: string;
  relationshipDetail2: string;
  hasSensitiveEmotion: string;
  emotionalContent: string;
}



// ----------------------------------------------------------------------
// 3. 메인 컴포넌트
// ----------------------------------------------------------------------

const SurveyPage = () => {
  const navigate = useNavigate();

  const { surveyData, setSurveyData } = useUIStore();

  // 현재 페이지 (1,2,3: API / 4: Fixed)
  const [currentSubStep, setCurrentSubStep] = useState(1); 
  
  // 데이터 상태
  const [questions, setQuestions] = useState<Question[]>([]);
  const [apiAnswers, setApiAnswers] = useState<Record<number, ApiAnswer>>(() => {
    if (surveyData?.apiResponses) {
      return surveyData.apiResponses.reduce((acc, curr) => ({
        ...acc,
        [curr.questionId]: curr
      }), {});
    }
    return {};
  });

  const [fixedAnswers, setFixedAnswers] = useState<FixedSurveyData>(() => {
    if (surveyData?.fixedResponses) {
      return {
        ...surveyData.fixedResponses,
        relationship: "" // 로컬 타입 호환용
      };
    }
    return {
      characterName: "",
      characterDescription: "",
      relationship: "",
      relationshipDetail1: "",
      relationshipDetail2: "",
      hasSensitiveEmotion: "",
      emotionalContent: ""
    };
  });

  // 초기화
  useEffect(() => {
    // MOCK_QUESTIONS 대신 import한 SURVEY_QUESTIONS 사용
    setQuestions(SURVEY_QUESTIONS); 
    window.scrollTo(0, 0);
  }, []);

  // 스텝 변경 시 스크롤 상단 이동
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentSubStep]);


  // --- 핸들러: API 답변 저장 ---
  const handleApiAnswerChange = (qId: number, optionId: number | null, text: string = "") => {
    setApiAnswers(prev => ({
      ...prev,
      [qId]: { questionId: qId, selectedOptionId: optionId, customText: text }
    }));
  };


  // --- 핸들러: 유효성 검사 ---
  const isStepValid = () => {
    // 1~3페이지: API 데이터 검사
    if (currentSubStep <= 3) {
      const currentQuestions = questions.filter(q => q.subStep === currentSubStep);
      return currentQuestions.every(q => {
        if (!q.isRequired) return true; // 필수 아니면 통과

        const ans = apiAnswers[q.id];
        if (!ans) return false; // 답변 객체 없음

        // 객관식 필수 체크
        if (q.type === "SINGLE" && ans.selectedOptionId === null) return false;
        
        // 주관식 필수 체크
        if (q.type === "TEXT" && !ans.customText.trim()) return false;

        return true;
      });
    } 
    
    // [수정] 4페이지: 필수 영역(이름, 관계 입력, 객관식 선택) 체크
    if (currentSubStep === 4) {
      return (
        fixedAnswers.characterName.trim() !== "" &&           // 이름 필수
        fixedAnswers.relationshipDetail1.trim() !== "" &&    // 관계 상세 1 필수
        fixedAnswers.relationshipDetail2.trim() !== "" &&    // 관계 상세 2 필수
        fixedAnswers.hasSensitiveEmotion !== ""              // 민감한 감정 여부(객관식) 필수
      );
    }

    return true;
  };

  // --- 핸들러: 네비게이션 ---
  const handleNext = () => {
    if (!isStepValid()) {
      alert("모든 필수 문항에 답해주세요!");
      return;
    }

    if (currentSubStep < 4) {
      setCurrentSubStep(prev => prev + 1);
    } else {
      handleSubmit(); // 4페이지에서 '제출하기' 클릭 시
    }
  };

  const handleBack = () => {
    if (currentSubStep > 1) {
      setCurrentSubStep(prev => prev - 1);
    } else {
      navigate("/upload/audio"); // 1페이지에서 뒤로가기
    }
  };

  // --- 핸들러: 최종 제출 ---
  const handleSubmit = () => {
    const finalPayload = {
      apiResponses: Object.values(apiAnswers),
      fixedResponses: fixedAnswers,
      // userId는 여기서 안 보내고, 나중에 토큰이나 로그인 정보에서 처리하는 게 일반적입니다.
    };

    console.log("🚀 [데이터 저장]:", finalPayload);
    
    // [핵심] 전역 스토어에 데이터 저장!
    setSurveyData(finalPayload); 
    
    navigate("/result");
  };


  // --- 렌더링: 동적 섹션 (1~3페이지) ---
  const renderDynamicSection = () => {
    const currentQuestions = questions.filter(q => q.subStep === currentSubStep);

    return currentQuestions.map((q) => {
      const myAnswer = apiAnswers[q.id];
      
      return (
        <SurveySection key={q.id} title={q.title}>
          {q.type === "SINGLE" && q.options?.map((opt) => {
            const isSelected = myAnswer?.selectedOptionId === opt.optionId;
            const isEtc = opt.hasEtc; // Mock Data에 정의된 hasEtc 사용

            return (
              <OptionButton
                key={opt.optionId}
                label={opt.label}
                selected={isSelected}
                onClick={() => handleApiAnswerChange(q.id, opt.optionId, isEtc ? (myAnswer?.customText || "") : "")}
                
                // 기타 옵션일 때만 입력창 관련 Props 전달
                etcValue={isEtc ? (myAnswer?.customText) : undefined}
                onEtcChange={isEtc ? (val) => handleApiAnswerChange(q.id, opt.optionId, val) : undefined}
              />
            );
          })}

          {q.type === "TEXT" && (
            <Input 
              placeholder={q.placeholder || "내용을 입력해주세요"}
              value={myAnswer?.customText || ""}
              onChange={(e) => handleApiAnswerChange(q.id, null, e.target.value)}
            />
          )}
        </SurveySection>
      );
    });
  };

  // --- 렌더링: 고정 섹션 (4페이지) ---
  const renderFixedSection = () => (
    <>
      {/* 섹션 1: 이름은 필수, 설명은 선택 */}
      <SurveySection title="AI 동반자의 이름과 설명을 입력해주세요">
        <div className="w-full space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-zinc-900 w-12 shrink-0">
              이름<span className="text-red-500 ml-0.5">*</span>
            </label>
            <Input
              placeholder="필수 입력"
              value={fixedAnswers.characterName}
              onChange={(e) => setFixedAnswers(prev => ({ ...prev, characterName: e.target.value }))}
            />
          </div>
          <div className="flex items-start gap-4">
            <label className="text-sm font-semibold text-zinc-900 w-12 shrink-0 mt-2">설명</label>
            <Input
              placeholder="선택 사항입니다"
              value={fixedAnswers.characterDescription}
              onChange={(e) => setFixedAnswers(prev => ({ ...prev, characterDescription: e.target.value }))}
            />
          </div>
        </div>
      </SurveySection>

      {/* 섹션 2: 관계 설정은 전체 필수 */}
      <SurveySection title="동반자와의 관계를 설정해주세요 *">
        <div className="w-full text-left">
          <div className="flex flex-wrap items-center gap-2 text-base text-zinc-900">
            <span>나는 </span>
            <input
              type="text"
              placeholder="예: 손녀"
              value={fixedAnswers.relationshipDetail1}
              onChange={(e) => setFixedAnswers(prev => ({ ...prev, relationshipDetail1: e.target.value }))}
              className="flex-1 min-w-[120px] px-3 py-2 border-2 border-zinc-300 rounded bg-white text-zinc-900 outline-none focus:border-blue-400"
            />
            <span> 이고,</span>
            <span>나의 동반자는 </span>
            <input
              type="text"
              placeholder="예: 할머니"
              value={fixedAnswers.relationshipDetail2}
              onChange={(e) => setFixedAnswers(prev => ({ ...prev, relationshipDetail2: e.target.value }))}
              className="flex-1 min-w-[120px] px-3 py-2 border-2 border-zinc-300 rounded bg-white text-zinc-900 outline-none focus:border-blue-400"
            />
            <span> 입니다.</span>
          </div>
        </div>
      </SurveySection>

      {/* 섹션 3: 민감한 감정 포함 여부 */}
      <SurveySection title="이 인물과의 대화에 민감한 감정이 포함될 수 있나요? *">
        <div className="w-full space-y-3">
          {["예", "아니요"].map(option => (
            <div
              key={option}
              onClick={() => setFixedAnswers(prev => ({ ...prev, hasSensitiveEmotion: option }))}
              className={`w-full flex items-center gap-3 p-4 rounded-full border-2 transition-all cursor-pointer ${
                fixedAnswers.hasSensitiveEmotion === option
                  ? "border-blue-500 bg-blue-500 text-white"
                  : "border-zinc-100 bg-zinc-50 text-zinc-900 hover:border-zinc-200"
              }`}
            >
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${fixedAnswers.hasSensitiveEmotion === option ? "border-white" : "border-zinc-300"}`}>
                {fixedAnswers.hasSensitiveEmotion === option && <div className="w-2.5 h-2.5 bg-white rounded-full" />}
              </div>
              <span className="font-medium text-left flex-1">{option}</span>
            </div>
          ))}
        </div>
      </SurveySection>

      {/* 섹션 4: 감정 콘텐츠 입력은 선택 */}
      <SurveySection title="이별, 상실, 추억 그리움 등 포함될 수 있는 감정을 적어주세요">
        <Input
          placeholder="선택 사항입니다"
          value={fixedAnswers.emotionalContent}
          onChange={(e) => setFixedAnswers(prev => ({ ...prev, emotionalContent: e.target.value }))}
        />
      </SurveySection>
    </>
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      {/* 헤더 */}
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
          {currentSubStep === 1 && "표정 · 성격은 어땠나요?"}
          {currentSubStep === 2 && "반응 · 언어는 어땠나요?"}
          {currentSubStep === 3 && "대화 스타일은 어땠나요?"}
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


// ----------------------------------------------------------------------
// 4. 하위 컴포넌트 (UI) - 수정됨
// ----------------------------------------------------------------------

const SurveySection = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <section className="w-full space-y-4 text-center">
    <h3 className="text-xl font-bold text-zinc-100">{title}</h3>
    <div className="w-full bg-white rounded-3xl p-6 shadow-xl space-y-3 text-zinc-900">
      {children}
    </div>
  </section>
);

// ✅ 수정됨: <button> -> <div> + onClick (입력창 버그 해결)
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
        
        {/* 기타 선택 시 입력창 노출 (조건부 렌더링) */}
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