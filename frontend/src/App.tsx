import { Routes, Route } from "react-router-dom";
import { PhotoBoothPage } from '@/pages/PhotoBoothPage';
import PhotoUploadPage from "@/pages/PhotoUploadPage";
import AudioUploadPage from "@/pages/AudioUploadPage";
import SurveyPage from "@/pages/SurveyPage";
import ResultPage from "@/pages/ResultPage";

function App() {
  return (
    <Routes>
      {/* 메인 페이지 - 포토부스 */}
      <Route path="/" element={<PhotoBoothPage />} />
      
      {/* 포토부스 페이지 */}
      <Route path="/booth" element={<PhotoBoothPage />} />

      {/* /upload/image는 사진 업로드 페이지 */}
      <Route path="/upload/image" element={<PhotoUploadPage />} />
      
      {/* /upload/audio 주소는 음성 업로드 페이지 */}
      <Route path="/upload/audio" element={<AudioUploadPage />} />

      {/* /survey 주소는 설문 페이지 */}
      <Route path="/survey" element={<SurveyPage />} />

      {/* /result 주소는 결과 확인 페이지 */}
      <Route path="/result" element={<ResultPage />} />

    </Routes>
  );
}

export default App;