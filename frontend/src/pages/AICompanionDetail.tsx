import { useNavigate, useParams } from 'react-router-dom';
import { Music, User, ChevronLeft, Trash2 } from 'lucide-react';
import Button from '@/components/common/Button';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { getAvatarDetail, deleteAvatar } from '@/api/avatarService';
import { type AvatarDetailResponse } from '@/types/avatar';

export default function AICompanionDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const mainRef = useRef<HTMLElement>(null);
  const [companion, setCompanion] = useState<AvatarDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const data = await getAvatarDetail(id);
        setCompanion(data);
      } catch (error) {
        console.error("상세 정보 조회 실패:", error);
        alert("정보를 불러오지 못했습니다.");
        navigate('/mypage');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDetail();

    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
  }, [id, navigate]);

  // 삭제 핸들러
  const handleWithdrawal = async () => {
    if (!id) return;
    const isConfirmed = window.confirm(
      '정말로 삭제하시겠습니까?\n삭제 시 해당 AI 동반자의 데이터는 삭제되며 복구가 불가능합니다.'
    );
    if (isConfirmed) {
      try {
        await deleteAvatar(id);
        alert('동반자가 삭제되었습니다.');

        navigate('/mypage');
      } catch (error) {
        console.error("삭제 실패:", error);
        alert("삭제 처리에 실패했습니다.");
      }
    }
  };

  if (isLoading) {
    return (
        <div className="min-h-screen bg-[#23262d] flex items-center justify-center text-white">
            <p>로딩 중...</p>
        </div>
    );
  }

  if (!companion) {
    return (
      <div className="min-h-screen bg-[#23262d] flex items-center justify-center text-white">
        <p>해당 동반자 정보를 찾을 수 없습니다.</p>
        <Button className="ml-4" onClick={() => navigate('/mypage')}>마이페이지로 돌아가기</Button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-x-hidden font-sans">
      
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.015] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[40rem] h-[40rem] rounded-full bg-sky-200/40 blur-[80px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50rem] h-[50rem] rounded-full bg-blue-100/50 blur-[100px]" />
      </div>

      <main ref={mainRef} className="relative z-10 w-full max-w-7xl mx-auto px-6 py-12 md:px-10 md:py-20">
          
          {/* 상단 헤더 영역 */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="w-full flex items-end justify-between mb-12"
          >
            <div>
              <span className="block text-xs font-bold uppercase tracking-[0.3em] text-sky-600 mb-3">
                AI Companion Detail
              </span>
            </div>

            <div className="flex gap-3">
              <button 
                className="group flex items-center gap-2 rounded-full border border-white/60 bg-white/40 px-5 py-2.5 text-sm font-medium text-slate-700 backdrop-blur-md transition-all hover:bg-white/60 hover:scale-105 hover:shadow-lg hover:text-sky-600"
                onClick={() => navigate('/mypage')} 
              >
                <ChevronLeft size={16} />
                <span>목록으로</span>
              </button>
              <button 
                className="group flex items-center gap-2 rounded-full border border-red-100 bg-red-50/30 px-5 py-2.5 text-sm font-medium text-red-400 backdrop-blur-md transition-all hover:bg-red-100/50 hover:scale-105 hover:shadow-lg hover:text-red-600"
                onClick={() => handleWithdrawal()} 
              >
                <Trash2 size={16} />
                <span>삭제하기</span>
              </button>
            </div>
          </motion.div>

          {/* 메인 컨텐츠 카드 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="w-full bg-white/40 backdrop-blur-2xl rounded-[3rem] p-8 md:p-14 border border-white/60 shadow-xl shadow-sky-100/20"
          >
            <div className="grid grid-cols-1 lg:grid-cols-[25rem_1fr] gap-12 lg:gap-20">
              
              {/* 왼쪽: 이미지 & 오디오 */}
              <div className="flex flex-col gap-6 h-full">
                {/* 이미지 프레임 */}
                <div className="relative w-full aspect-[3/4] bg-white/50 rounded-3xl overflow-hidden border border-white/80 shadow-sm flex items-center justify-center group">
                  {companion.imageUrl ? (
                    <img 
                      src={companion.imageUrl} 
                      alt="Profile" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                        <User size={40} className="opacity-20"/>
                        <span className="text-sm font-light">이미지 없음</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
                </div>
                
                {/* 오디오 플레이어 스타일 */}
                <div className="bg-white/60 p-5 rounded-3xl border border-white/70 shadow-sm backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-2 text-sky-600">
                    <Music className="w-4 h-4" />
                    <span className="text-xs font-bold tracking-widest uppercase">Voice Data</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-3 truncate font-light">
                     {companion.voiceUrl ? "생성된 음성 파일 재생" : "음성 파일이 존재하지 않습니다"}
                  </p>
                  {companion.voiceUrl && (
                    <audio 
                        controls 
                        src={companion.voiceUrl} 
                        className="w-full h-8 opacity-80 hover:opacity-100 transition-opacity" 
                        style={{ filter: "sepia(10%) saturate(80%)" }}
                    />
                  )}
                </div>
              </div>

              {/* 오른쪽: 정보 영역 */}
              <div className="flex flex-col gap-10">
                <div className="border-b border-slate-200/60 pb-6">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 block">
                        Identity
                    </span>
                    <h2 className="text-4xl font-light text-slate-800 flex items-center gap-3">
                        {companion.name || "Unknown"}
                        {companion.dead && (
                            <span className="text-xs px-2 py-1 rounded-md bg-slate-100 text-slate-500 font-medium tracking-tight align-middle border border-slate-200">
                                Deceased
                            </span>
                        )}
                    </h2>
                </div>

                <div className="space-y-8">
                  {/* 설명 */}
                  <div className="group">
                    <span className="text-xs font-bold text-sky-500/80 uppercase tracking-[0.2em] mb-3 block">
                        Description
                    </span>
                    <p className="text-lg text-slate-600 font-light leading-relaxed bg-white/30 p-6 rounded-2xl border border-white/60">
                      {companion.description || "설명이 입력되지 않았습니다."}
                    </p>
                  </div>

                  {/* 관계 설정 */}
                  <div>
                    <span className="text-xs font-bold text-sky-500/80 uppercase tracking-[0.2em] mb-3 block">
                        Relationship
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-lg font-light text-slate-700 bg-sky-50/50 p-6 rounded-2xl border border-sky-100/50">
                      <span className="opacity-60">나는</span>
                      <span className="font-medium text-sky-700 px-1 relative">
                        {companion.memberRole || "(미입력)"}
                        <span className="absolute bottom-0 left-0 w-full h-[1px] bg-sky-300"></span>
                      </span>
                      <span className="opacity-60">이고, 이 분은</span>
                      <span className="font-medium text-sky-700 px-1 relative">
                        {companion.avatarRole || "(미입력)"}
                        <span className="absolute bottom-0 left-0 w-full h-[1px] bg-sky-300"></span>
                      </span>
                      <span className="opacity-60">입니다.</span>
                    </div>
                  </div>

                  {/* 설문 답변 리스트 */}
                <div className="flex flex-col gap-4">
                  <span className="text-xs font-bold text-sky-500/80 uppercase tracking-[0.2em]">
                    Detail Q&A
                  </span>
                  <div className="bg-white/30 rounded-3xl border border-white/60 p-1">
                    <div className="max-h-[20rem] overflow-y-auto space-y-2 p-2 custom-scrollbar">
                      {companion.answers.map((item, index) => (
                        <div key={index} className="bg-white/60 hover:bg-white/80 transition-colors p-5 rounded-2xl border border-white/50 shadow-sm">
                          <span className="text-[10px] font-bold text-sky-500 tracking-wider block mb-2 uppercase">
                              Question 0{index + 1}
                          </span>
                          <p className="text-sm font-medium text-slate-700 mb-1 opacity-70">
                              {item.question}
                          </p>
                          <p className="text-base text-slate-800 font-normal leading-relaxed">
                              {item.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </motion.div>
      </main>
    </div>
  );
}