import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, LogOut, Plus, X, User, Mail } from 'lucide-react'; // 디자인용 아이콘 추가
import { motion } from 'framer-motion'; // 애니메이션 라이브러리 추가

import Button from '@/components/common/Button';
import ImageDisplay from '@/components/common/ImageDisplay';
import Input from '@/components/common/Input';
import { type AvatarSummary } from '@/types/avatar'; 
import { getMyAvatars } from '@/api/avatarService';
import { useAuthStore } from '@/stores/useAuthStore';
import { checkNicknameDuplicate } from '@/api/meService';
import LandingHeader from "@/components/common/LandingHeader";
import { useAvatarStore } from "@/stores/avatarStore";

const MyPage = () => {
  const navigate = useNavigate();
  const { setReturnPath } = useAvatarStore();

  //------------------- 회원 정보 관리 (최신 로직 유지) ------------------
  const { user, updateProfile, withdraw } = useAuthStore();

  // 수정 관련 상태 (모달)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [isDuplicateChecked, setIsDuplicateChecked] = useState(false);
  
  // 정보 수정 버튼 클릭시 모달 오픈
  const handleOpenEditModal = () => {
    setEditNickname(user ? user.nickname : '');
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
  
  //------------------- AI 동반자 목록 (최신 로직 유지) ------------------
  // AI 동반자 목록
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
    setReturnPath('/mypage'); // 돌아올 경로는 마이페이지
    navigate('/upload/image');
  };


  return (
    <div className="relative min-h-screen bg-[#f0f9ff] text-slate-900 overflow-x-hidden font-sans">
      
      {/* ---------------- Background Effects (Landing Style) ---------------- */}
      {/* SVG Noise Texture */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />
      
      {/* Animated Blobs */}
      <motion.div
        animate={{
          filter: [
            "blur(60px) saturate(1.0)",
            "blur(60px) saturate(1.4)",
            "blur(60px) saturate(1.0)",
          ],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <motion.div
          animate={{ x: [-50, 50, -50], y: [-30, 30, -30], scale: [1, 1.1, 1] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/40 mix-blend-multiply blur-3xl"
        />
        <motion.div
          animate={{ x: [30, -30, 30], y: [20, -20, 20], scale: [1.1, 0.9, 1.1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/40 mix-blend-multiply blur-3xl"
        />
      </motion.div>

      <LandingHeader />
      
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-24 md:px-10 md:py-32">
        {/* Title Section */}
        <div className="mb-12 md:mb-16">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-2 block text-xs font-bold uppercase tracking-[0.3em] text-sky-600"
          >
            My Profile
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-light tracking-tight text-slate-900"
          >
            마이페이지
          </motion.h1>
        </div>

        {/* ---------------- Section 1: 회원 정보 (Glassmorphism) ---------------- */}
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full rounded-[2.5rem] border border-white/60 bg-white/40 p-8 md:p-10 shadow-xl shadow-sky-200/10 backdrop-blur-2xl mb-16"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                
                <div className="flex flex-col md:flex-row gap-6 md:gap-12 w-full">
                      <div className="flex items-center gap-4 group">
                        <div className="w-14 h-14 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 group-hover:scale-110 transition-transform duration-300">
                          <User size={28} strokeWidth={1.5} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nickname</span>
                          <span className="text-2xl font-semibold text-slate-800">{user ? user.nickname : <span className='text-slate-400'>-</span>}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 group">
                        <div className="w-14 h-14 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 group-hover:scale-110 transition-transform duration-300">
                          <Mail size={28} strokeWidth={1.5} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Email</span>
                          <span className="text-xl font-medium text-slate-700">{user ? user.email : <span className='text-slate-400'>-</span>}</span>
                        </div>
                      </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto shrink-0 mt-4 md:mt-0">
                  <Button 
                    className="flex-1 md:flex-none h-12 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all hover:scale-105 border-none"
                    onClick={handleOpenEditModal}
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    정보 수정
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="
                      flex-1 md:flex-none h-12 px-6 rounded-full border-none
                      bg-white/80 backdrop-blur-md 
                      text-slate-500 shadow-sm shadow-slate-200/50 
                      transition-all duration-300 hover:scale-105
                      hover:bg-red-50 hover:shadow-md hover:shadow-red-200/50
                    "
                    onClick={handleWithdrawal}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    회원 탈퇴
                  </Button>
                </div>
            </div>
        </motion.section>

        {/* ---------------- Section 2: AI 동반자 목록 ---------------- */}
        <section className="w-full">
            <div className="flex items-end justify-between mb-8 px-2">
                <h2 className="text-2xl md:text-3xl font-light text-slate-900 flex items-center gap-3">
                    나의 AI 동반자
                    <span className="text-sm font-bold bg-sky-100 text-sky-600 px-3 py-1 rounded-full">{companions.length}</span>
                </h2>
            </div>

          {isLoadingAvatars ? (
             <div className="flex flex-col items-center justify-center py-20 bg-white/30 rounded-3xl backdrop-blur-sm border border-white/40">
                <div className="animate-pulse text-slate-500 font-medium">로딩 중...</div>
             </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
              
              {/* API 데이터 매핑 */}
              {companions.map((partner, index) => (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  key={partner.avatarId}
                  onClick={() => handleCardClick(partner.avatarId)}
                  className="group relative flex flex-col h-96 rounded-4xl overflow-hidden bg-white cursor-pointer shadow-lg shadow-sky-900/5 hover:shadow-2xl hover:shadow-sky-400/20 transition-all duration-300 hover:-translate-y-2 border border-white/60"
                >
                  <div className="h-full w-full overflow-hidden relative">
                    <ImageDisplay 
                      src={partner.imageUrl} 
                      alt={partner.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                    />
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-to-t from-slate-900/90 via-slate-900/10 to-transparent opacity-80" />
                    
                    {/* Content Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 p-8 flex flex-col gap-1">
                      <h3 className="text-2xl font-bold text-white group-hover:text-sky-300 transition-colors">
                        {partner.name}
                      </h3>
                      <p className="text-sm text-slate-200 line-clamp-2 leading-relaxed font-light opacity-90 whitespace-pre-line">
                        {partner.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {/* Create New Card */}
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * companions.length }}
                onClick={handleCreateNew}
                className="group relative flex flex-col items-center justify-center h-96 rounded-4xl border-2 border-dashed border-sky-200 hover:border-sky-400 bg-white/30 hover:bg-white/60 backdrop-blur-sm transition-all cursor-pointer"
              >
                <div className="w-20 h-20 rounded-full bg-white shadow-sm flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 text-sky-500">
                  <Plus className="w-8 h-8" />
                </div>
                <span className="text-lg font-bold text-slate-600 group-hover:text-sky-600 transition-colors">
                  새 동반자 만들기
                </span>
              </motion.button>
            </div>
          )}
        </section>

      </main>

      {/* ---------------- 정보 수정 모달 (Light Theme) ---------------- */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-4xl overflow-hidden shadow-2xl border border-white/80"
          >
            <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">정보 수정</h2>
              <button onClick={handleCloseModal} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Input
                    label="새 닉네임"
                    placeholder="변경할 닉네임을 입력하세요"
                    value={editNickname}
                    // Input 컴포넌트의 스타일 오버라이드 (프로젝트 설정에 따라 다를 수 있음)
                    className="bg-slate-50 border-slate-200 focus:border-sky-500 text-slate-900"
                    onChange={(e) => {
                      setEditNickname(e.target.value);
                      setIsDuplicateChecked(false);
                    }}
                  />
                </div>
                <Button 
                  variant="secondary" 
                  className="mb-1 h-13 shrink-0 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 border-none" 
                  onClick={handleCheckDuplicate}
                >
                  중복 확인
                </Button>
              </div>
              
              {isDuplicateChecked && (
                <motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-sm text-sky-600 ml-1 font-medium flex items-center gap-1">
                  ✓ 사용 가능한 닉네임입니다.
                </motion.div>
              )}
            </div>

            <div className="p-6 bg-slate-50/50 flex gap-3">
              <Button 
                fullWidth 
                variant="outline" 
                className="bg-white border-slate-200 text-slate-500 hover:bg-slate-50 rounded-xl h-12"
                onClick={() => setIsEditModalOpen(false)}
              >
                취소
              </Button>
              <Button 
                fullWidth 
                disabled={!isDuplicateChecked}
                className="bg-sky-500 hover:bg-sky-600 text-white rounded-xl h-12 shadow-lg shadow-sky-500/20 disabled:opacity-50 disabled:shadow-none"
                onClick={handleUpdateComplete}
              >
                수정 완료
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default MyPage;