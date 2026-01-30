import { useState, useEffect, useRef } from "react";
import { Home, CheckCircle, Music, User, Loader2, ListChecks } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import { useUIStore } from "@/stores/uiStore";
import axiosInstance from "@/api/instance";
import { SURVEY_QUESTIONS } from "@/constants/surveyData"; // [1] 공통 데이터 import

const ResultPage = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  

  // Store 데이터 가져오기
  const { 
    photoUrl, photoFile, 
    audioUrl, audioFile, audioName, 
    surveyData 
  } = useUIStore();

  const profile = surveyData?.fixedResponses;
  const answers = surveyData?.apiResponses || [];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // 답변 찾기 헬퍼 함수
  const getAnswerDisplay = (questionId: number) => {
    const answer = answers.find(a => a.questionId === questionId);
    if (!answer) return "답변 없음";

    const question = SURVEY_QUESTIONS.find(q => q.id === questionId);
    
    // 객관식: 옵션 라벨 찾기 (기타인 경우 입력 텍스트 병기)
    if (question?.type === "SINGLE" && answer.selectedOptionId) {
      const option = question.options?.find(o => o.optionId === answer.selectedOptionId);
      if (option?.hasEtc) return `기타: ${answer.customText}`;
      return option?.label || "알 수 없음";
    }

    // 주관식: 입력 텍스트
    return answer.customText || "입력 내용 없음";
  };

  const handleSubmit = async () => {
    // 필수 데이터 체크
    if (!photoFile || !audioFile || !surveyData) {
      alert("필수 데이터가 부족합니다. 처음부터 다시 진행해주세요.");
      return;
    }

    // 파일 타입 검증
    if (!photoFile.type.startsWith("image/")) {
      alert("이미지 파일 형식이 올바르지 않습니다.");
      return;
    }

    if (!audioFile.type.startsWith("audio/")) {
      alert("오디오 파일 형식이 올바르지 않습니다.");
      return;
    }

    // 파일 크기 검증 (예: 10MB 제한)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (photoFile.size > MAX_SIZE || audioFile.size > MAX_SIZE) {
      alert("파일 크기가 너무 큽니다. (최대 10MB)");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("image", photoFile);
      formData.append("voice", audioFile);
      
      const jsonPayload = JSON.stringify({
        survey: surveyData.apiResponses,
        profile: surveyData.fixedResponses
      });
      formData.append("data", new Blob([jsonPayload], { type: "application/json" }));

      console.log("📤 전송 시작...");
      await axiosInstance.post("/avatars", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      alert("생성 완료!");
      navigate("/booth");
    } catch (error) {
      console.error("생성 실패:", error);
      alert("오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col font-sans">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <div className="w-10" />
        <StepIndicator steps={["업로드", "설문", "결과 확인"]} currentStep={2} />
        <IconButton onClick={() => navigate("/")}><Home className="w-6 h-6" /></IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start pt-4 pb-32 px-4 md:px-6 w-full max-w-6xl mx-auto overflow-y-auto">
        
        {/* 타이틀 */}
        <div className="text-center mb-10">
          <div className="inline-flex p-3 bg-green-500/10 rounded-full mb-4">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold mb-2">최종 확인</h1>
          <p className="text-zinc-500">입력하신 정보를 바탕으로 나만의 AI 동반자를 생성합니다.</p>
        </div>

        {/* 카드 섹션 */}
        <div className="w-full bg-white rounded-[2.5rem] p-8 md:p-12 shadow-2xl text-zinc-900 border border-zinc-200">
          <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-12 lg:gap-20">
            
            {/* [왼쪽] 이미지 & 오디오 */}
            <div className="flex flex-col gap-8 h-full">
              {/* 이미지 */}
              <div className="flex-1 min-h-[400px] w-full bg-zinc-100 rounded-3xl overflow-hidden shadow-inner border border-zinc-200 relative flex items-center justify-center p-4">
                {photoUrl ? (
                  <img 
                  src={photoUrl} 
                  alt="Profile" 
                  className="max-w-full max-h-full object-contain shadow-sm" 
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-zinc-400">이미지 없음</div>
                )}
              </div>
              
              {/* 오디오 */}
              <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-100 shadow-sm">
                <div className="flex items-center gap-2 mb-3 text-zinc-600 font-bold">
                  <Music className="w-5 h-5 text-blue-500" />
                  <span>목소리 데이터</span>
                </div>
                <p className="text-xs text-zinc-400 mb-2 truncate">{audioName || "녹음된 파일"}</p>
                {audioUrl && <audio controls src={audioUrl} className="w-full h-10" />}
              </div>
            </div>

            {/* [오른쪽] 프로필 및 설문 정보 */}
            <div className="flex flex-col gap-8">
              <h2 className="text-2xl font-bold flex items-center gap-2 border-b-2 border-zinc-100 pb-4">
                <User className="w-7 h-7 text-blue-600" />
                프로필 & 설문 요약
              </h2>

              <div className="space-y-6">
                {/* 1. 이름 */}
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-zinc-400 uppercase">이름</span>
                  <p className="text-2xl font-bold text-zinc-900">{profile?.characterName || "-"}</p>
                </div>

                {/* 2. 설명 */}
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-zinc-400 uppercase">설명</span>
                  <p className="text-base text-zinc-700 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                    {profile?.characterDescription || "설명이 없습니다."}
                  </p>
                </div>

                {/* 3. 관계 (문장형 + 색상 강조) */}
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-zinc-400 uppercase">관계 설정</span>
                  <div className="text-lg font-medium text-zinc-800 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                    <span>나는 </span>
                    <span className="text-blue-600 font-bold underline decoration-blue-300 decoration-2 underline-offset-4 mx-1">
                      {profile?.relationshipDetail1 || "(미입력)"}
                    </span>
                    <span> 이고, 동반자는 </span>
                    <span className="text-blue-600 font-bold underline decoration-blue-300 decoration-2 underline-offset-4 mx-1">
                      {profile?.relationshipDetail2 || "(미입력)"}
                    </span>
                    <span> 입니다.</span>
                  </div>
                </div>

                {/* 4. 민감한 감정 여부 (OX 표시) */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold text-zinc-400 uppercase">민감한 감정 여부</span>
                    <div className="flex items-center gap-3">
                      {/* [수정] O는 푸른색, X는 빨간색으로 변경 및 텍스트 제거 */}
                      {profile?.hasSensitiveEmotion === "예" ? (
                        <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-2xl font-black border-2 border-blue-200">O</div>
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl font-black border-2 border-red-200">X</div>
                      )}
                    </div>
                  </div>

                  {/* 5. 포함되는 감정 (항상 노출 및 스타일 수정) */}
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold text-zinc-400 uppercase">포함된 감정 내용</span>
                    {/* [수정] 답변 없음 처리 및 왼쪽 파란 막대(border-l-4) 스타일 적용 */}
                    <p className="text-sm font-semibold text-zinc-800 bg-zinc-50 p-3 rounded-r-xl border-l-4 border-blue-400">
                      {profile?.emotionalContent?.trim() || "답변 없음"}
                    </p>
                  </div>
                </div>

                {/* 6. 설문 데이터 리스트 */}
                <div className="pt-6 border-t border-zinc-100">
                  <h3 className="text-lg font-bold flex items-center gap-2 mb-4 text-zinc-800">
                    <ListChecks className="w-5 h-5 text-green-600" />
                    상세 설문 데이터
                  </h3>
                  <div className="space-y-3 bg-zinc-50 p-6 rounded-2xl border border-zinc-200/60 max-h-75 overflow-y-auto custom-scrollbar">
                    {SURVEY_QUESTIONS.map((q, idx) => (
                      <div key={q.id} className="border-b border-zinc-200 pb-3 last:border-0 last:pb-0">
                        <p className="text-xs font-bold text-zinc-400 mb-1">Q{idx + 1}. {q.title}</p>
                        <p className="text-sm font-semibold text-zinc-800 pl-1 border-l-4 border-blue-400">
                          {getAnswerDisplay(q.id)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>

        {/* 하단 버튼 */}
      <div className="fixed bottom-0 left-0 right-0 p-8 bg-linear-to-t from-zinc-950 via-zinc-950/90 to-transparent flex justify-center z-20">
        <div className="w-full max-w-lg flex gap-4">
          {/* [수정] 이전 페이지(navigate(-1))로 이동하도록 변경 */}
          <Button 
            variant="secondary" 
            className="flex-1 bg-white text-zinc-900 border-none hover:bg-zinc-200" 
            onClick={() => navigate(-1)} 
            disabled={isSubmitting}
          >
            이전으로
          </Button>
            <Button variant="primary" className="flex-[1.5] shadow-xl" 
            onClick={() => navigate('/pre-photo/select-ai')} 
            disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> 생성 중...</> : "생성하기"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ResultPage;