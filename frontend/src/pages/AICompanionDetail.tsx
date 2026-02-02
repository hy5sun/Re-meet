import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Home, Download, Share2, Heart, MessageSquare, Music, User } from 'lucide-react';
import Button from '@/components/common/Button';
import IconButton from '@/components/common/IconButton';
import ImageDisplay from '@/components/common/ImageDisplay';
import AudioWaveform from '@/components/common/AudioWaveform';
import { useEffect, useRef } from 'react';

// AI 동반자 상세조회 Mock 데이터
const MOCK_COMPANION_DETAILS = [
  {
    id: 1,
    name: '푸들이',
    description: '기분 안 좋을 때 말 안 해도 알아주는 나의 소중한 강아지입니다. 언제나 내 곁을 지켜줘요.',
    photoUrl: '/mock/poodle.jpg',
    audioName: 'poodle_voice_01.mp3',
    audioUrl: '/mock/voice_sample.mp3',
    memberRole: '주인',
    avatarRole: '강아지',
    hasSensitiveEmotion: '예',
    surveySummary: [
      { question: '성격은 어떤가요?', answer: '활발하고 애교가 많아요' },
      { question: '주로 무엇을 하나요?', answer: '공놀이를 하거나 무릎 위에 앉아있어요' },
      { question: '나를 어떻게 생각하나요?', answer: '세상에서 제일 소중한 유일한 친구' },
      { question: '기억에 남는 에피소드는?', answer: '처음 만난 날 꼬리를 흔들며 달려오던 순간' }
    ],
  },
  {
    id: 2,
    name: '푸들이',
    description: '기분 안 좋을 때 말 안 해도 알아주는 나의 소중한 강아지입니다. 언제나 내 곁을 지켜줘요.',
    photoUrl: '/mock/poodle.jpg',
    audioName: 'poodle_voice_01.mp3',
    audioUrl: '/mock/voice_sample.mp3',
    memberRole: '주인',
    avatarRole: '강아지',
    hasSensitiveEmotion: '예',
    surveySummary: [
      { question: '성격은 어떤가요?', answer: '활발하고 애교가 많아요' },
      { question: '주로 무엇을 하나요?', answer: '공놀이를 하거나 무릎 위에 앉아있어요' },
      { question: '나를 어떻게 생각하나요?', answer: '세상에서 제일 소중한 유일한 친구' },
      { question: '기억에 남는 에피소드는?', answer: '처음 만난 날 꼬리를 흔들며 달려오던 순간' }
    ],
  },
  {
    id: 3,
    name: '푸들이',
    description: '기분 안 좋을 때 말 안 해도 알아주는 나의 소중한 강아지입니다. 언제나 내 곁을 지켜줘요.',
    photoUrl: '/mock/poodle.jpg',
    audioName: 'poodle_voice_01.mp3',
    audioUrl: '/mock/voice_sample.mp3',
    memberRole: '주인',
    avatarRole: '강아지',
    hasSensitiveEmotion: '예',
    surveySummary: [
      { question: '성격은 어떤가요?', answer: '활발하고 애교가 많아요' },
      { question: '주로 무엇을 하나요?', answer: '공놀이를 하거나 무릎 위에 앉아있어요' },
      { question: '나를 어떻게 생각하나요?', answer: '세상에서 제일 소중한 유일한 친구' },
      { question: '기억에 남는 에피소드는?', answer: '처음 만난 날 꼬리를 흔들며 달려오던 순간' }
    ],
  },
  
];

export default function AICompanionDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
  }, [id]);


  const companion = MOCK_COMPANION_DETAILS.find(c => c.id === Number(id));

  if (!companion) {
    return (
      <div className="min-h-screen bg-[#23262d] flex items-center justify-center text-white">
        <p>해당 동반자 정보를 찾을 수 없습니다.</p>
        <Button className="ml-4" onClick={() => navigate('/mypage')}>마이페이지로 돌아가기</Button>
      </div>
    );
  }

  const handleWithdrawal = () => {
    const isConfirmed = window.confirm(
      '정말로 삭제하시겠습니까?\n삭제 시 해당 AI 동반자의 데이터는 삭제되며 복구가 불가능합니다.'
    );
    if (isConfirmed) {
      navigate('/mypage'); // 마이페이지로 이동
      alert('동반자가 삭제되었습니다.');
    }
  };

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
                  {companion.photoUrl ? (
                    <img 
                    src={companion.photoUrl} 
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
                  <p className="text-xs text-zinc-400 mb-2 truncate">{companion.audioName || "녹음된 파일"}</p>
                  {companion.audioUrl && <audio controls src={companion.audioUrl} className="w-full h-10" />}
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

                  {/* 3. 관계  */}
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

                  {/* 4. 민감한 감정 여부 */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-bold text-zinc-400 uppercase">민감한 감정 여부</span>
                      <div className="flex items-center gap-3">
                        {companion.hasSensitiveEmotion === "예" ? (
                          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-2xl font-black border-2 border-blue-200">O</div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl font-black border-2 border-red-200">X</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 5. 상세 설문 답변 */}
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-bold text-zinc-400 uppercase">상세 설문 답변</span>
                  <div className="bg-zinc-50 rounded-2xl border border-zinc-100 p-4">
                    <div className="max-h-80 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                      {companion.surveySummary.map((item, index) => (
                        <div key={index} className="bg-white p-4 rounded-xl border border-zinc-100 shadow-sm">
                          <span className="text-xs font-bold text-blue-500 block mb-1">Q. {item.question}</span>
                          <p className="text-zinc-800 font-medium text-sm">{item.answer}</p>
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