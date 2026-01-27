import { Home, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";

const SurveyPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        <IconButton onClick={() => navigate("/")} className="hover:bg-transparent">
          <ChevronLeft className="w-6 h-6 text-zinc-500 hover:text-white transition-colors" />
        </IconButton>

        <StepIndicator
          steps={["업로드", "설문", "결과 확인"]}
          currentStep={1}
        />

        <IconButton onClick={() => navigate("/")}>
          <Home className="w-6 h-6" />
        </IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-4xl mx-auto">
        <div className="w-full bg-white rounded-[2rem] p-8 md:p-12 shadow-2xl text-zinc-900">
          <h1 className="text-3xl font-bold mb-8 text-center">설문 페이지</h1>
          
          <p className="text-center text-zinc-600 mb-12">
            설문 내용이 여기에 들어갑니다.
          </p>

          <div className="flex justify-end">
            <Button
              variant="primary"
              className="px-8 py-3"
              onClick={() => navigate("/result")}
            >
              결과 확인
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SurveyPage;
