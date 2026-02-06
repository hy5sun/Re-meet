import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";

import { PhotoBoothPage } from "@/pages/PhotoBoothPage";
import { fetchMe } from "@/api/meService";
import { useAuthStore } from "@/stores/useAuthStore";
import { WebRTCTestPage } from "@/pages/WebRTCTestPage";
import { PhotoDecoratePage } from "@/pages/afterPhoto_DecoratePage";
import  PhotoDownloadPage  from "@/pages/afterPhoto_DownloadPage";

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

import LoginModal from "@/components/modals/LoginModal";
import SignupPage from "@/pages/SignupPage";

function App() {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setError = useAuthStore((s) => s.setError);

  /**
   * [FIX] 앱 초기화 시 인증 상태 검증 로직 수정
   *
   * 변경 전 문제:
   * - 새로고침 시 무조건 서버에 /auth/me 요청 → 404 또는 500 에러
   * - 에러 발생 시 무조건 로그아웃 처리 → 새로고침 = 로그아웃
   *
   * 변경 내용:
   * - localStorage(persist)에 인증 상태가 없으면 서버 요청 자체를 스킵
   * - 401(인증 만료)일 때만 로그아웃, 500(서버 에러) 등은 기존 세션 유지
   *   → 서버 일시적 장애 시에도 사용자가 로그아웃되지 않음
   */
  useEffect(() => {
    const initAuth = async () => {
      if (!useAuthStore.getState().isAuthenticated) return;

      setLoading(true);
      try {
        const user = await fetchMe();
        setUser(user);
        setError(null);
      } catch (e: any) {
        // 401만 로그아웃 (토큰 갱신까지 실패한 경우)
        // 500 등 서버 에러 → persist에서 복원된 세션 유지
        if (e?.response?.status === 401) {
          useAuthStore.setState({
            isAuthenticated: false,
            user: null,
            error: null,
          });
        }
      } finally {
        setLoading(false);
      }
    };
    initAuth();
    // eslint-disable-next-line
  }, []);

  return (
    <>
    <LoginModal />
    <Routes>
      {/* 메인 페이지 - 포토부스 */}
      <Route path="/" element={<Landing />} />
      {/* 회원가입 페이지 */}
        <Route path="/signup" element={<SignupPage />} />
      {/* 랜딩 페이지 확인용 경로 */}
      <Route path="/landing" element={<Landing />} />
      <Route path="/album" element={<AlbumPage />} />
      {/* 랜딩 페이지 확인용 경로 */}
      <Route path="/landing2" element={<Landing2 />} />
      {/* /upload/image는 사진 업로드 페이지 */}
      <Route path="/AIgenerate/upload/image" element={<PhotoUploadPage />} />
      {/* /upload/audio 주소는 음성 업로드 페이지 */}
      <Route path="/AIgenerate/upload/audio" element={<AudioUploadPage />} />
      {/* /survey 주소는 설문 페이지 */}
      <Route path="/AIgenerate/survey" element={<SurveyPage />} />
      {/* /result 주소는 결과 확인 페이지 */}
      <Route path="/AIgenerate/result" element={<ResultPage />} />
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
      <Route path="/after-photo/decorate" element={<PhotoDecoratePage />} />
      <Route path="/after-photo/download" element={<PhotoDownloadPage />} />
    </Routes>
    </>
  );
}

export default App;
