import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Home, Grid, Users, User, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '@/components/common/Button';
import { useSessionStore } from '@/stores/useSessionStore';
import { fetchMyResult, fetchRoomResults } from '@/api/roomService';
import LandingHeader from "@/components/common/LandingHeader";
import PeerAudio from "@/components/common/PeerAudio";
import { useWebRTCStore } from '@/stores/useWebRTCStore';
import { usePhotoBoothStore } from '@/stores/photoBoothStore';
import { usePrePhotoStore } from '@/stores/prePhotoStore';
import { useRoomStore } from '@/stores/useRoomStore';

interface ParticipantData {
  memberId: string;
  nickname?: string;
  finalImageUrl: string;
}

interface MyResultData {
  memberId: string;
  finalImageUrl: string;
  timelapseUrl: string | null;
}

const PhotoDownloadPage = () => {
  const navigate = useNavigate();
  const { roomCode } = useSessionStore();
  const { leaveRoom } = useWebRTCStore();
  const roomInfo = useRoomStore((state) => state.roomInfo);

  const [activeTab, setActiveTab] = useState<'mine' | 'others'>('mine');
  const [isLoading, setIsLoading] = useState(true);
  const [myResult, setMyResult] = useState<MyResultData | null>(null);
  const [participants, setParticipants] = useState<ParticipantData[]>([]);
  const isLeavingRef = useRef(false);

  // 전체 세션 정리 함수
  const cleanupSession = () => {
    isLeavingRef.current = true;
    console.log("세션 정리 - WebRTC/WebSocket 연결 종료 및 상태 초기화");
    leaveRoom();
    const myStream = useWebRTCStore.getState().myStream;
    if (myStream) {
      myStream.getTracks().forEach(track => track.stop());
    }
    useSessionStore.getState().reset();
    usePhotoBoothStore.getState().clearAllMedia();
    usePhotoBoothStore.getState().setEnhancedImageUrl(null);
    usePhotoBoothStore.getState().setLatestCutUrl(null);
    usePrePhotoStore.getState().reset();
  };

  // 홈으로 이동 (정리 후 네비게이트)
  const goHome = () => {
    cleanupSession();
    navigate('/');
  };
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 페이지 이탈 시 WebRTC 연결 및 Room 상태 초기화
  useEffect(() => {
    return () => {
      console.log("다운로드 페이지 이탈 - WebRTC 연결 종료");
      leaveRoom();
    };
  }, [leaveRoom]);

  useEffect(() => {
    const loadData = async (isFirstLoad: boolean) => {
      if (!roomCode) {
        if (isLeavingRef.current) return;
        alert("방 정보(roomCode)가 없어 데이터를 불러올 수 없습니다.");
        navigate('/')
        return;
      }

      if (isFirstLoad) setIsLoading(true);

      try {
        // 1. 내 결과물 가져오기 (이미 성공했다면 다시 부르지 않도록)
        if (!myResult) {
          try {
            const myRes = await fetchMyResult(roomCode);
            if (myRes.data) {
              setMyResult(myRes.data);
            }
          } catch (e) { 
            console.error("내 사진을 불러오는데 실패했습니다:", e); 
          }
        }
        // 2. 전체 결과물 가져오기
        try {
          const roomRes = await fetchRoomResults(roomCode);
          if (roomRes.data?.participants) {
            // API 결과(memberId)와 Store 정보(nickname) 매핑
            const currentRoomMembers = useRoomStore.getState().roomInfo?.participants || [];
            
            const participantsWithNickname = roomRes.data.participants.map((p: any) => {
              // memberId와 일치하는 참여자 찾기
              const memberInfo = currentRoomMembers.find(m => m.id === p.memberId);
              return {
                ...p,
                // store에 닉네임이 있으면 사용, 없으면 기존 로직(undefined -> 렌더링 시 "참여자 N") 유지
                nickname: memberInfo?.nickname || p.nickname 
              };
            });
            setParticipants(participantsWithNickname);
          }
        } catch (e) { 
          console.error("친구들 사진을 불러오는데 실패했습니다:", e); 
        }
      } finally {
        // 어떤 결과든 한 번이라도 통신이 끝나면 로딩 해제
        setIsLoading(false);
      }
    };
    // 최초 1회 즉시 실행 (로딩 스피너 뜸)
    loadData(true);

    // 3초마다 반복 실행 (로딩 스피너 안 뜸)
    pollingRef.current = setInterval(() => loadData(false), 3000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [roomCode, navigate, myResult]);

  const handleDownload = async (url: string, fileName: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) { 
      window.open(url, '_blank'); }
  };

  const otherParticipants = participants.filter(p => p.memberId !== myResult?.memberId);

  if (isLoading && !myResult) {
    return (
      <div className="h-screen bg-[#f0f9ff] flex items-center justify-center text-slate-500 font-sans">
        <RefreshCw className="animate-spin mr-2 text-sky-400" /> 
        <span className="tracking-wide font-light">추억을 현상하는 중...</span>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-x-hidden font-sans flex flex-col">
      <PeerAudio />

      {/* ─── 0. 배경 효과 ─── */}
      <div className="fixed inset-0 z-0 opacity-[0.03] mix-blend-multiply"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }}
      />
      <motion.div animate={{ filter: ["saturate(0.9)", "saturate(1.2)", "saturate(0.9)"] }} transition={{ duration: 10, repeat: Infinity }} className="fixed inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/30 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/30 blur-[100px]" />
      </motion.div>

      <LandingHeader />

      <main className="relative z-10 flex-1 flex flex-col items-center w-full max-w-[95rem] mx-auto pt-[12vh] px-[5vw] pb-10">
        
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="relative z-[110] flex bg-white/40 p-1.5 rounded-[2rem] backdrop-blur-xl border border-white/60 shadow-lg mb-[6vh] shrink-0"
        >
          <button 
            onClick={() => setActiveTab('mine')} 
            className={`flex items-center gap-2 px-8 py-3 rounded-[1.5rem] text-sm font-bold transition-all duration-300 ${
              activeTab === 'mine' ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:bg-white/50'
            }`}
          >
            <User size={18} /> 내 사진
          </button>
          <button 
            onClick={() => setActiveTab('others')} 
            className={`flex items-center gap-2 px-8 py-3 rounded-[1.5rem] text-sm font-bold transition-all duration-300 ${
              activeTab === 'others' ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:bg-white/50'
            }`}
          >
            <Users size={18} /> 친구들 사진
          </button>
        </motion.div>

        <div className="w-full flex justify-center min-h-[50vh]">
          <AnimatePresence mode='wait'>
            
            {/* [Tab 1] 내 사진 탭 */}
            {activeTab === 'mine' && (
              <motion.div 
                key="mine" 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }} 
                exit={{ opacity: 0, scale: 0.95 }} 
                className="flex flex-col lg:flex-row gap-[6vw] items-center justify-center w-full max-w-[65rem]"
              >
                <motion.div className="relative" whileHover={{ rotate: 0, scale: 1.02 }} initial={{ rotate: -2 }}>
                  <div className="relative aspect-[4/3] w-full max-w-[34rem] bg-white p-4 pb-20 rounded-[4px] shadow-2xl border border-slate-100">
                    <div className="w-full h-full bg-slate-50 overflow-hidden relative shadow-inner">
                      <img src={myResult?.finalImageUrl} className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute bottom-6 left-0 w-full text-center">
                      <p className="font-serif italic text-slate-400 text-xl tracking-widest opacity-80">Re:meet</p>
                    </div>
                  </div>
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-8 bg-white/30 backdrop-blur-sm -rotate-2 border border-white/40" />
                </motion.div>
                
                <div className="flex flex-col gap-6 w-full max-w-sm text-center lg:text-left">
                  <h2 className="text-4xl font-light text-slate-800 leading-tight">촬영 완료! <br/><strong className="font-bold">나만의 기록</strong></h2>
                  <div className="flex flex-col gap-4">
                    <Button 
                      className="h-14 bg-sky-500 hover:bg-sky-600 text-white rounded-2xl shadow-xl font-bold tracking-wide transition-all hover:-translate-y-1" 
                      onClick={() => myResult && handleDownload(myResult.finalImageUrl, 'my_photo.png')}
                    >
                      <Download className="w-5 h-5 mr-2" /> 사진 저장하기
                    </Button>

                    <Button
                      className="h-14 bg-sky-100 hover:bg-sky-200 text-sky-700 rounded-2xl shadow-md font-bold tracking-wide transition-all hover:-translate-y-1"
                      onClick={() => { cleanupSession(); navigate('/album'); }}
                    >
                      <Grid className="w-4 h-4 mr-2" /> 앨범으로 이동
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="h-14 bg-white/60 border border-white text-slate-500 hover:bg-white hover:text-sky-600 transition-all rounded-2xl shadow-sm hover:shadow-md"
                      onClick={goHome}
                    >
                      <Home className="w-5 h-5 mr-2" /> 홈으로 가기
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* [Tab 2] 친구들 사진 탭 */}
            {activeTab === 'others' && (
              <motion.div 
                key="others" 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0 }} 
                className="w-full max-w-[90rem]"
              >
                {/* ... (친구들 리스트 로직 동일) */}
                <div className="flex items-center justify-center mb-10 px-4">
                  <h3 className="text-lg font-medium text-slate-600 tracking-wide">함께한 친구들 <span className="font-bold text-sky-500 ml-1 text-xl">{otherParticipants.length}</span></h3>
                </div>

                {otherParticipants.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-slate-400 bg-white/30 rounded-[2.5rem] border border-white/60 shadow-inner backdrop-blur-sm mx-auto max-w-2xl">
                    <Users size={40} className="text-sky-300 mb-4 opacity-80" />
                    <p className="text-lg font-medium text-slate-600">아직 도착한 사진이 없어요</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-center gap-x-10 gap-y-16 px-4 pb-20"> 
                    {otherParticipants.map((item, idx) => (
                      <motion.div key={item.memberId} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }} className="group w-full md:w-[calc(50%-2.5rem)] max-w-[34rem]">
                        <div className="relative aspect-[4/3] w-full bg-white p-4 pb-20 rounded-[4px] shadow-lg group-hover:shadow-2xl transition-all duration-300 border border-slate-100">
                          <div className="w-full h-full bg-slate-50 overflow-hidden relative shadow-inner">
                            <img src={item.finalImageUrl} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                              <button onClick={() => handleDownload(item.finalImageUrl, `friend_${idx}.png`)} className="p-5 bg-white/95 rounded-full shadow-xl text-sky-500 hover:scale-110 transition-transform">
                                <Download size={28} />
                              </button>
                            </div>
                          </div>
                          <div className="absolute bottom-6 left-0 w-full text-center">
                            <span className="font-serif italic text-slate-400 text-base tracking-wider opacity-90">{item.nickname || `참여자 ${idx + 1}`}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default PhotoDownloadPage;