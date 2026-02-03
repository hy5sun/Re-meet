import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";

import { PhotoBoothPage } from "@/pages/PhotoBoothPage";
import { fetchMe } from "@/api/meService";
import { useAuthStore } from "@/stores/useAuthStore";
import { WebRTCTestPage } from "@/pages/WebRTCTestPage";
import { PhotoDecoratePage } from "@/pages/PhotoDecoratePage";

import PhotoUploadPage from "@/pages/PhotoUploadPage";
import AudioUploadPage from "@/pages/AudioUploadPage";
import SurveyPage from "@/pages/SurveyPage";
import ResultPage from "@/pages/ResultPage";
import MyPage from "@/pages/MyPage";
import AICompanionDetail from "@/pages/AICompanionDetail";
import AlbumPage from "@/pages/AlbumPage";

import PrePhotoSelectAIpartner from "@/pages/prePhoto_1_SelectAIpartner";
import Landing from "@/pages/Landing";
import PrePhotoWaitingRoom from "@/pages/prePhoto_2_WaitingRoom";
import PrePhotoSelectBg from "@/pages/prePhoto_3_SelectBg";
import PrePhotoWaitingPage from "@/pages/prePhoto_4_WaitingPage";
import Landing2 from "@/pages/Landing2";

function App() {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setError = useAuthStore((s) => s.setError);
  const clearUser = useAuthStore((s) => s.logout); // logout이 상태 초기화 역할

  useEffect(() => {
    const initAuth = async () => {
      setLoading(true);
      try {
        const user = await fetchMe();
        setUser(user);
        setError(null);
      } catch (e) {
        clearUser();
      } finally {
        setLoading(false);
      }
    };
    // accessToken 쿠키가 있으면만 시도
    if (document.cookie.includes("accessToken")) {
      initAuth();
    } else {
      clearUser();
    }
    // eslint-disable-next-line
  }, []);

  return (
    <Routes>
      {/* 메인 페이지 - 포토부스 */}
      <Route path="/" element={<Landing />} />
      {/* 랜딩 페이지 확인용 경로 */}
      <Route path="/landing" element={<Landing />} />
      <Route path="/album" element={<AlbumPage />} />
      {/* 랜딩 페이지 확인용 경로 */}
      <Route path="/landing2" element={<Landing2 />} />
      {/* /upload/image는 사진 업로드 페이지 */}
      <Route path="/upload/image" element={<PhotoUploadPage />} />
      {/* /upload/audio 주소는 음성 업로드 페이지 */}
      <Route path="/upload/audio" element={<AudioUploadPage />} />
      {/* /survey 주소는 설문 페이지 */}
      <Route path="/survey" element={<SurveyPage />} />
      {/* /result 주소는 결과 확인 페이지 */}
      <Route path="/result" element={<ResultPage />} />
      {/* /mypage 주소는 마이페이지 */}
      <Route path="/mypage" element={<MyPage />} />
      {/* /mypage 주소는 마이페이지 */}
      <Route path="/mypage/companion/:id" element={<AICompanionDetail />} />
      {/* WebRTC 테스트 페이지 */}
      <Route path="/webrtc-test" element={<WebRTCTestPage />} />
      {/* Prephoto 경로 */}
      <Route
        path="/pre-photo/select-ai"
        element={<PrePhotoSelectAIpartner />}
      />
      <Route path="/pre-photo/waiting-room" element={<PrePhotoWaitingRoom />} />
      <Route path="/pre-photo/select-bg" element={<PrePhotoSelectBg />} />
      <Route path="/pre-photo/waiting" element={<PrePhotoWaitingPage />} />
      {/* 포토부스 페이지 */}
      <Route path="/booth" element={<PhotoBoothPage />} />
      {/* 사진 꾸미기 페이지 */}
      <Route path="/decorate" element={<PhotoDecoratePage />} />
    </Routes>
  );
}

export default App;
