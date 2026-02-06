import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronLeft, Mail, User, Lock, Check, Eye, EyeOff, AlertCircle } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import IconButton from "@/components/common/IconButton";
import { join } from "@/api/authService";
import { useUIStore } from "@/stores/uiStore";
import { checkNicknameDuplicate, checkEmailDuplicate } from '@/api/meService';

export default function SignupPage() {
  const navigate = useNavigate();
  const { openLoginModal } = useUIStore();

  const [form, setForm] = useState({
    email: "",
    nickname: "",
    password: "",
  });
  
  const [isEmailDuplicateChecked, setIsEmailDuplicateChecked] = useState(false);
  const [isNicknameDuplicateChecked, setIsNicknameDuplicateChecked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 이메일 형식 검사 함수 (테스트를 위해 @와 뒤에 문자만 있으면 허용하도록 수정)
  const validateEmail = (email: string) => {
    const emailRegex = /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣._%+-]+@[a-zA-Z0-9.-]+$/;
    return emailRegex.test(email);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    
    if (name === "email") {
      setIsEmailDuplicateChecked(false);
      setError(null);
    }
    if (name === "nickname") setIsNicknameDuplicateChecked(false);
  };

  const handleCheckEmailDuplicate = async () => {
    if (!form.email.trim()) return alert('이메일을 입력해주세요.');
    
    if (!validateEmail(form.email)) {
      setError("올바른 이메일 형식이 아닙니다.");
      return;
    }

    try {
      await checkEmailDuplicate(form.email);
      alert('사용 가능한 이메일입니다.');
      setIsEmailDuplicateChecked(true);
      setError(null);
    } catch (error: any) {
      const msg = error.response?.data?.message || '이미 사용 중인 이메일입니다.';
      alert(msg);
      setIsEmailDuplicateChecked(false);
    }
  };

  const handleCheckNicknameDuplicate = async () => {
    if (!form.nickname.trim()) return alert('닉네임을 입력해주세요.');
    try {
      await checkNicknameDuplicate(form.nickname);
      alert('사용 가능한 닉네임입니다.');
      setIsNicknameDuplicateChecked(true);
    } catch (error: any) {
      const msg = error.response?.data?.message || '이미 사용 중인 닉네임입니다.';
      alert(msg);
      setIsNicknameDuplicateChecked(false);
    }
  };

  const handleSignup = async () => {
    if (!validateEmail(form.email)) {
      setError("이메일 형식을 확인해주세요.");
      return;
    }
    if (!form.email || !form.nickname || !form.password) {
      alert("모든 필드를 입력해주세요.");
      return;
    }
    if (!isEmailDuplicateChecked || !isNicknameDuplicateChecked) {
      alert("중복 확인을 완료해주세요.");
      return;
    }
    if (form.password.length < 8) {
      setError("비밀번호는 최소 8자 이상이어야 합니다.");
      return;
    }

    try {
      await join(form);
      alert("회원가입이 완료되었습니다.");
      navigate("/");
      setTimeout(() => openLoginModal(), 100);
    } catch (err: any) {
      setError(err.response?.data?.message || "회원가입 중 오류가 발생했습니다.");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f0f9ff] text-slate-900 flex flex-col relative overflow-hidden font-sans">
      
      {/* 배경 데코레이션 */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}
      />
      <motion.div
        animate={{ filter: ["blur(60px) saturate(1.0)", "blur(60px) saturate(1.4)", "blur(60px) saturate(1.0)"] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div className="absolute top-[-10%] left-[-10%] h-[50vw] w-[50vw] rounded-full bg-sky-200/40 mix-blend-multiply blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[60vw] w-[60vw] rounded-full bg-blue-100/40 mix-blend-multiply blur-3xl" />
      </motion.div>

      <nav className="relative z-50 flex w-full items-center justify-between px-6 py-8 md:px-10">
        <IconButton onClick={() => navigate(-1)} className="hover:bg-white/50 shadow-sm">
          <ChevronLeft className="w-6 h-6 text-slate-700" />
        </IconButton>
        <button type="button" onClick={() => navigate("/")} className="text-xl font-medium tracking-tighter text-slate-900/80 hover:text-sky-600 transition-colors">
          Re:meet
        </button>
      </nav>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md bg-white/60 backdrop-blur-3xl p-10 rounded-[2.5rem] shadow-2xl shadow-sky-900/5 border border-white">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-2">회원가입</h1>
            <p className="text-slate-500 text-xs font-light">나만의 AI 파트너와 만날 준비를 해보세요.</p>
          </div>
          
          <div className="space-y-5">
            {/* 이메일 입력 섹션 */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">
                <Mail size={12} className="text-sky-500" />
                Email
              </label>
              <div className="flex items-stretch gap-2 h-11">
                <Input 
                  name="email" 
                  value={form.email} 
                  onChange={handleChange} 
                  placeholder="example@email.com" 
                  className={`flex-1 bg-white/50 border-white/80 focus:bg-white transition-all h-full text-sm ${form.email && !validateEmail(form.email) ? 'border-rose-300' : ''}`}
                />
                <Button 
                  variant="outline" 
                  className={`min-w-[6.5rem] h-full rounded-xl text-[11px] font-bold transition-all border whitespace-nowrap
                    ${isEmailDuplicateChecked 
                      ? 'bg-sky-50 text-sky-500 border-sky-200' 
                      : 'bg-white/80 text-slate-600 border-slate-200 hover:border-sky-300'}`}
                  onClick={handleCheckEmailDuplicate}
                  disabled={isEmailDuplicateChecked}
                >
                  {isEmailDuplicateChecked ? "확인 완료" : "중복 확인"}
                </Button>
              </div>
              {form.email && !validateEmail(form.email) && (
                <p className="text-[10px] text-rose-500 ml-1 font-bold flex items-center gap-1">
                  <AlertCircle size={10} /> 올바른 형식이 아닙니다 (@ 포함 필수)
                </p>
              )}
              {isEmailDuplicateChecked && (
                <p className="mt-4 text-[10px] text-sky-600 ml-1 font-bold flex items-center gap-1">
                  <Check size={10} /> 사용 가능한 이메일입니다.
                </p>
              )}
            </div>

            {/* 닉네임 입력 섹션 */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">
                <User size={12} className="text-sky-500" />
                Nickname
              </label>
              <div className="flex items-stretch gap-2 h-11">
                <Input name="nickname" value={form.nickname} onChange={handleChange} placeholder="사용할 닉네임" className="flex-1 bg-white/50 border-white/80 focus:bg-white transition-all h-full text-sm" />
                <Button variant="outline" className={`min-w-[6.5rem] h-full rounded-xl text-[11px] font-bold transition-all border whitespace-nowrap ${isNicknameDuplicateChecked ? 'bg-sky-50 text-sky-500 border-sky-200' : 'bg-white/80 text-slate-600 border-slate-200 hover:border-sky-300'}`} onClick={handleCheckNicknameDuplicate} disabled={isNicknameDuplicateChecked}>
                  {isNicknameDuplicateChecked ? "확인 완료" : "중복 확인"}
                </Button>
              </div>
              {isNicknameDuplicateChecked && <p className="mt-4 text-[10px] text-sky-600 ml-1 font-bold flex items-center gap-1">
                <Check size={10} /> 사용 가능한 닉네임입니다.</p>}
            </div>

            {/* 비밀번호 입력 섹션 (눈 아이콘 적용) */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">
                <Lock size={12} className="text-sky-500" />
                Password
              </label>
              <div className="relative flex items-center h-11">
                <Input 
                  name="password" 
                  type={showPassword ? "text" : "password"} 
                  value={form.password} 
                  onChange={handleChange} 
                  placeholder="비밀번호 (8자 이상)" 
                  className="w-full bg-white/50 border-white/80 focus:bg-white transition-all h-full pr-12 text-sm" 
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 text-slate-400 hover:text-sky-500 transition-colors focus:outline-none">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-rose-500 text-[10px] font-bold text-center bg-rose-50 py-2 rounded-lg border border-rose-100">
                {error}
              </motion.p>
            )}

            <Button 
              onClick={handleSignup} 
              className={`w-full mt-4 py-3.5 rounded-2xl text-[12px] font-black tracking-widest transition-all shadow-xl
                ${(form.email && form.nickname && form.password.length >= 8 && isEmailDuplicateChecked && isNicknameDuplicateChecked && validateEmail(form.email))
                  ? "bg-sky-500 text-white shadow-sky-200 hover:bg-sky-600 hover:-translate-y-0.5"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                }`}
              disabled={!form.email || !form.nickname || form.password.length < 8}
            >
              가입하기
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}