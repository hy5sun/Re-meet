import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, LogOut, Plus, X } from 'lucide-react';

import Button from '@/components/common/Button';
import ImageDisplay from '@/components/common/ImageDisplay';
import Input from '@/components/common/Input';
import { type AvatarSummary } from '@/types/avatar'; 
import { getMyAvatars } from '@/api/avatarService';
import { useAuthStore } from '@/stores/useAuthStore';
import { checkNicknameDuplicate } from '@/api/meService';
import LandingHeader from "@/components/common/LandingHeader";

const MyPage = () => {
  const navigate = useNavigate();

  //------------------- 회원 정보 관리 ------------------
  const { user, updateProfile, withdraw, isLoading } = useAuthStore();

  // 수정 관련 상태 (모달)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [isDuplicateChecked, setIsDuplicateChecked] = useState(false);
  
  // 정보 수정 버튼 클릭시 모달 오픈
  const handleOpenEditModal = () => {
    setEditNickname(user.nickname);
    setIsDuplicateChecked(false);
    setIsEditModalOpen(true);
  };
  
  // 모달 닫기 버튼
  const handleCloseModal = () => {
    if (window.confirm('수정사항이 반영되지 않습니다. 정말 닫으시겠습니까?')) {
      setIsEditModalOpen(false);
    }
  };
  
  // 중복 확인 로직 (Mock)
  const handleCheckDuplicate = async () => {
    if (!editNickname.trim()) return alert('닉네임을 입력해주세요.');
    // 현재 내 닉네임과 같다면 중복체크 불필요 (또는 통과)
    if (user && editNickname === user.nickname) {
      setIsDuplicateChecked(true);
      return;
    }
    try {
      // 200 OK면 사용 가능
      await checkNicknameDuplicate(editNickname);
      alert('사용 가능한 닉네임입니다.');
      setIsDuplicateChecked(true);
    } catch (error: any) {
      // 409 Conflict 등 에러 처리
      const msg = error.response?.data?.message || '이미 사용 중인 닉네임입니다.';
      alert(msg);
      setIsDuplicateChecked(false);
    }
  };
  
  // 수정 완료
  const handleUpdateComplete = async () => {
    try {
      await updateProfile({ nickname: editNickname });
      setIsEditModalOpen(false);
      alert('정보 수정이 완료되었습니다.');
    } catch (error) {
      // 에러 메시지는 store에서 처리 혹은 여기서 추가 처리
      console.error(error);
    }
  };

  // 회원 탈퇴 핸들러
  const handleWithdrawal = async () => {
    const isConfirmed = window.confirm(
      '정말로 회원 탈퇴를 하시겠습니까?\n탈퇴 시 모든 데이터는 삭제되며 복구가 불가능합니다.'
    );
    if (isConfirmed) {
      try {
        await withdraw();
        alert('회원 탈퇴가 완료되었습니다. 그동안 이용해주셔서 감사합니다.');
        window.location.href = '/';
      } catch (error) {
        console.error(error);
        alert("탈퇴 처리에 실패했습니다.");
      }
    }
  };
  
  //------------------- AI 동반자 목록 ------------------
  // AI 동반자 목록 (Mock)
  const [companions, setCompanions] = useState<AvatarSummary[]>([]);
  const [isLoadingAvatars, setIsLoadingAvatars] = useState(false);

  useEffect(() => {
    const fetchAvatars = async () => {
      try {
        setIsLoadingAvatars(true);
        // 페이지네이션 필요 시 page, size 파라미터 조정 (현재는 1페이지 100개로 전체 조회처럼 처리)
        const data = await getMyAvatars(1, 100); 
        setCompanions(data.avatars);
      } catch (error) {
        console.error("아바타 목록 로드 실패:", error);
      } finally {
        setIsLoadingAvatars(false);
      }
    };
    fetchAvatars();
  }, []);

  const handleCardClick = (id: string) => {
    navigate(`/mypage/companion/${id}`);
  };

  const handleCreateNew = () => {
    navigate('/upload/image');
  };


  return (
    <div className="min-h-screen bg-[#23262d] text-white flex flex-col font-sans">
      <LandingHeader />
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-10 md:px-10 md:py-16">
        <h1 className="text-3xl md:text-4xl font-bold mb-10 md:mb-14">마이페이지</h1>

        {/* ---------------- Section 1: 회원 정보 ---------------- */}
        <section className="w-full bg-white rounded-3xl mt-8 mb-8 p-6 md:p-8 shadow-lg border border-zinc-800/50 flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            <div className="flex flex-col md:flex-row md:items-center gap-4 w-full">

                <div className="inline-flex items-center px-4 py-2 border-l-4 border-blue-500 rounded-r-lg">
                    <span className="text-xl font-bold text-zinc-900">닉네임 : {user.nickname}</span>
                </div>

                <div className="inline-flex items-center px-4 py-2 border-l-4 border-blue-500 rounded-r-lg">
                    <span className="text-xl font-bold text-zinc-500">email : {user.email}</span>
                </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto shrink-0 mt-4 md:mt-0">
              <Button 
                className="flex-1 md:flex-none
                    bg-blue-500 text-white 
                    hover:bg-blue-600 hover:text-white"
                onClick={handleOpenEditModal}
              >
                <Settings className="w-4 h-4 mr-2" />
                정보 수정
              </Button>
              <Button 
                variant="outline"
                className="flex-1 md:flex-none border-zinc-300 text-zinc-900 hover:border-red-500 hover:bg-red-500 hover:text-red-500"
                onClick={handleWithdrawal}
              >
                <LogOut className="w-4 h-4 mr-2" />
                회원 탈퇴
              </Button>
            </div>
        </section>

        {/* ---------------- Section 2: AI 동반자 목록 ---------------- */}
        <section className="w-full bg-white rounded-3xl mt-8 mb-8 p-8 md:p-10 shadow-lg">
            <h2 className="text-zinc-800 text-xl md:text-2xl font-bold mb-8 flex items-center gap-2">
                나의 AI 동반자 목록조회
              <span className="text-blue-500 text-lg ml-1">{companions.length}</span>
            </h2>

          {/* Grid Layout for Cards */}
          {isLoadingAvatars ? (
             <div className="text-center text-zinc-500 py-10">로딩 중...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
              
              {/* API 데이터 매핑 */}
              {companions.map((partner) => (
                <div
                  key={partner.avatarId} // avatarId 사용
                  onClick={() => handleCardClick(partner.avatarId)}
                  className="group relative flex flex-col h-88 rounded-3xl overflow-hidden bg-zinc-900 cursor-pointer shadow-lg hover:shadow-xl hover:shadow-blue-900/10 transition-all hover:-translate-y-1"
                >
                  <div className="h-[65%] w-full overflow-hidden">
                    <ImageDisplay 
                      src={partner.imageUrl} 
                      alt={partner.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-zinc-900 via-transparent to-transparent opacity-60" />
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col gap-2 bg-gradient-to-t from-zinc-900 via-zinc-900 to-transparent pt-12">
                     <div className="flex justify-between items-end">
                        <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
                          {partner.name}
                        </h3>
                     </div>
                    <p className="text-sm text-zinc-400 line-clamp-2 leading-relaxed whitespace-pre-line">
                      {partner.description}
                    </p>
                  </div>
                </div>
              ))}
              
              <button
                onClick={handleCreateNew}
                className="group relative flex flex-col items-center justify-center h-88 rounded-3xl border-2 border-dashed border-zinc-700 hover:border-blue-500 bg-zinc-900/50 hover:bg-zinc-900 transition-all cursor-pointer"
              >
                <div className="w-16 h-16 rounded-full bg-zinc-800 group-hover:bg-blue-500/20 flex items-center justify-center mb-4 transition-colors">
                  <Plus className="w-8 h-8 text-zinc-00 group-hover:text-blue-500" />
                </div>
                <span className="text-lg font-bold text-zinc-00 group-hover:text-blue-400">
                  새 동반자 만들기
                </span>
              </button>
            </div>
          )}
        </section>

      </main>

      {/* ---------------- 정보 수정 모달 ---------------- */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">

            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <h2 className="text-xl font-bold text-zinc-900">정보 수정</h2>
              <button onClick={handleCloseModal} className="p-1 hover:bg-zinc-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-zinc-400" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label="새 닉네임"
                    placeholder="변경할 닉네임을 입력하세요"
                    value={editNickname}
                    onChange={(e) => {
                      setEditNickname(e.target.value);
                      setIsDuplicateChecked(false);
                    }}
                  />
                </div>
                <Button 
                  variant="secondary" 
                  className="mb-2 h-14 shrink-0" 
                  onClick={handleCheckDuplicate}
                >
                  중복 확인
                </Button>
              </div>
              
              {isDuplicateChecked && (
                <p className="text-xs text-blue-500 ml-1 font-medium">
                  중복 확인이 완료되었습니다.
                </p>
              )}
            </div>

            <div className="p-6 bg-zinc-50 flex gap-3">
              <Button 
                fullWidth 
                variant="outline" 
                className="bg-white border-zinc-200 text-zinc-500"
                onClick={() => setIsEditModalOpen(false)}
              >
                취소
              </Button>
              <Button 
                fullWidth 
                disabled={!isDuplicateChecked}
                onClick={handleUpdateComplete}
              >
                수정 완료
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyPage;