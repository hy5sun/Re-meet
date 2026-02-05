import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Home, Download, Share2, Heart, MessageSquare, Music, User } from 'lucide-react';
import Button from '@/components/common/Button';
import IconButton from '@/components/common/IconButton';
import ImageDisplay from '@/components/common/ImageDisplay';
import AudioWaveform from '@/components/common/AudioWaveform';
import { useEffect, useRef, useState } from 'react';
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
        await deleteAvatar(id); // API 호출
        alert('동반자가 삭제되었습니다.');
        navigate('/mypage'); // 마이페이지로 이동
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
    <div className="min-h-screen bg-[#23262d] text-white flex flex-col font-sans">
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-10 md:px-10 md:py-16">
          <div className="w-full flex items-end justify-between mb-10 md:mb-14">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">
                AI 동반자 상세 조회
              </h1>
            </div>

            <div className="flex gap-3">
              <Button 
                className="bg-white text-zinc-900 border-none hover:bg-zinc-200 px-6 py-2 h-auto" 
                onClick={() => navigate('/mypage')} 
              >
                목록으로
              </Button>
              <Button 
                className="bg-white text-zinc-900 border-none hover:bg-zinc-200 px-6 py-2 h-auto" 
                onClick={() => handleWithdrawal()} 
              >
                삭제하기
              </Button>
            </div>
          </div>


          <div className="w-full bg-white rounded-3xl p-8 md:p-12 shadow-2xl text-zinc-900 border border-zinc-200">
            <div className="grid grid-cols-1 lg:grid-cols-[25rem_1fr] gap-12 lg:gap-20">
              
              <div className="flex flex-col gap-8 h-full">
                {/* 이미지 */}
                <div className="flex-1 min-h-100 w-full bg-zinc-100 rounded-3xl overflow-hidden shadow-inner border border-zinc-200 relative flex items-center justify-center p-4">
                  {companion.imageUrl ? (
                    <img 
                      src={companion.imageUrl} 
                      alt="Profile" 
                      className="max-w-full max-h-full object-contain shadow-sm" 
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-zinc-400">이미지 없음</div>
                  )}
                </div>
                
                {/* 오디오 - voiceUrl 사용 */}
                <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-100 shadow-sm">
                  <div className="flex items-center gap-2 mb-3 text-zinc-600 font-bold">
                    <Music className="w-5 h-5 text-blue-500" />
                    <span>목소리 데이터</span>
                  </div>
                  {/* 파일명 정보가 API에 없으므로 기본 텍스트 처리 */}
                  <p className="text-xs text-zinc-400 mb-2 truncate">
                     {companion.voiceUrl ? "생성된 음성 파일" : "음성 파일 없음"}
                  </p>
                  {companion.voiceUrl && <audio controls src={companion.voiceUrl} className="w-full h-10" />}
                </div>
              </div>

              <div className="flex flex-col gap-8">
                <h2 className="text-2xl font-bold flex items-center gap-2 border-b-2 border-zinc-100 pb-4">
                  <User className="w-7 h-7 text-blue-600" />
                  프로필 & 설문 요약
                </h2>

                <div className="space-y-6">
                  {/* 1. 이름 */}
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-zinc-400 uppercase">이름</span>
                    <p className="text-2xl font-bold text-zinc-900">{companion.name || "-"}</p>
                  </div>

                  {/* 2. 설명 */}
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-zinc-400 uppercase">설명</span>
                    <p className="text-base text-zinc-700 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                      {companion.description || "설명이 없습니다."}
                    </p>
                  </div>

                  {/* 3. 관계 - API 필드 매핑 확인 */}
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-zinc-400 uppercase">관계 설정</span>
                    <div className="text-lg font-medium text-zinc-800 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                      <span>나는 </span>
                      <span className="text-blue-600 font-bold underline decoration-blue-300 decoration-2 underline-offset-4 mx-1">
                        {companion.memberRole || "(미입력)"}
                      </span>
                      <span> 이고, 동반자는 </span>
                      <span className="text-blue-600 font-bold underline decoration-blue-300 decoration-2 underline-offset-4 mx-1">
                        {companion.avatarRole || "(미입력)"}
                      </span>
                      <span> 입니다.</span>
                    </div>
                  </div>

                  {/* 4. 생존 여부 (API: dead 필드) */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-bold text-zinc-400 uppercase">고인 여부</span>
                      <div className="flex items-center gap-3">
                        {companion.dead ? (
                           <span className="text-zinc-600">예</span>
                        ) : (
                           <span className="text-zinc-600">아니오</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 5. 상세 설문 답변 - API의 answers 배열 매핑 */}
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-bold text-zinc-400 uppercase">상세 설문 답변</span>
                  <div className="bg-zinc-50 rounded-2xl border border-zinc-100 p-4">
                    <div className="max-h-80 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                      {/* API 구조에 맞춰 map 변경 */}
                      {companion.answers.map((item, index) => (
                        <div key={index} className="bg-white p-4 rounded-xl border border-zinc-100 shadow-sm">
                          <span className="text-xs font-bold text-blue-500 block mb-1">
                              Q. {item.question}
                          </span>
                          <p className="text-zinc-800 font-medium text-sm">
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
        </div>
      </main>
    </div>
  );
}