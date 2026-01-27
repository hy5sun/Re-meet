import { Home, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import StepIndicator from "@/components/common/StepIndicator";
import ImageDisplay from "@/components/common/ImageDisplay";
import { useUIStore } from "@/stores/uiStore";
import axiosInstance from "@/api/instance";

const ResultPage = () => {
  const navigate = useNavigate();

  const { photoFile, photoUrl, audioFile, audioUrl } = useUIStore();

  const handleSubmit = async () => {
    if (!photoFile || !audioFile) {
      alert("이미지와 음성 파일이 필수입니다!");
      return;
    }

    try {
      const formData = new FormData();
      
      formData.append("image", photoFile);
      formData.append("voice", audioFile);
      
      // Debugging logs
      console.log("📤 전송 시작...");
      
      const response = await axiosInstance.post("/avatars", formData, {
        headers: {
          "Content-Type": "multipart/form-data", 
        },
      });

      console.log("✅ 성공:", response.data);
      alert("데이터 전송 성공!");
      
    } catch (error) {
      console.error("❌ 전송 실패:", error);
      alert("전송 중 오류가 발생했습니다. (콘솔 확인)");
    }
  };


  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-6 shrink-0">
        
        <StepIndicator steps={["업로드", "설문", "결과 확인"]} currentStep={2} />
        <IconButton onClick={() => navigate("/")}><Home className="w-6 h-6" /></IconButton>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-4xl mx-auto">
        <div className="w-full bg-white rounded-[2rem] p-8 md:p-12 shadow-2xl text-zinc-900">
          
          {/* 상단 타이틀 */}
          <div className="flex flex-col items-center mb-12">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-4xl font-bold mb-2 text-center">확인 및 생성</h1>
            <p className="text-zinc-600 text-lg text-center">
              업로드한 데이터를 확인하고 생성을 완료하세요.
            </p>
          </div>

          {/* 1. 이미지 확인 섹션 (수정됨) */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-6">업로드한 이미지</h2>
            <div className="w-48 h-48 mx-auto">
               {photoUrl ? (
                 <ImageDisplay src={photoUrl} className="w-full h-full shadow-lg" />
               ) : (
                 <div className="w-full h-full bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-400">
                   이미지 없음
                 </div>
               )}
            </div>
          </div>

          {/* 2. 음성 확인 섹션 (수정됨) */}
          {audioUrl && (
            <div className="bg-blue-50 rounded-xl p-6 border border-blue-200 mb-8">
              <h3 className="font-bold text-lg mb-4">업로드한 음성</h3>
              <div className="flex items-center gap-4">
                <audio controls src={audioUrl} className="w-full" />
              </div>
            </div>
          )}

          {/* 생성하기 버튼 (이벤트 연결) */}
          <div className="mb-8 flex justify-end">
            <Button 
              variant="primary" 
              className="px-12 py-3" 
              onClick={handleSubmit}
            >
              생성하기
            </Button>
          </div>

        </div>
      </main>
    </div>
  );
};

export default ResultPage;
