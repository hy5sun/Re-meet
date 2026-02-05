import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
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
  const [error, setError] = useState<string | null>(null);
  const [isEmailDuplicateChecked, setIsEmailDuplicateChecked] = useState(false);
  const [isNicknameDuplicateChecked, setIsNicknameDuplicateChecked] = useState(false);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 닉네임 중복 확인 로직
  const handleCheckEmailDuplicate = async () => {
    if (!form.email.trim()) return alert('이메일을 입력해주세요.');
    try {
      await checkEmailDuplicate(form.email);
      alert('사용 가능한 이메일입니다.');
      setIsEmailDuplicateChecked(true);
    } catch (error: any) {
      const msg = error.response?.data?.message || '이미 사용 중인 이메일입니다.';
      alert(msg);
      setIsEmailDuplicateChecked(false);
    }
  };

  // 닉네임 중복 확인 로직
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
    if (!form.email || !form.nickname || !form.password) {
      alert("모든 필드를 입력해주세요.");
      return;
    }

    try {
      await join(form);
      
      alert("회원가입이 완료되었습니다. 로그인해주세요.");
      navigate("/");
      setTimeout(() => openLoginModal(), 100);
      
    } catch (err: any) {
      if (err.response?.status === 409) {
        setError(err.response.data.message || "이미 존재하는 이메일입니다.");
      } else {
        setError("회원가입 중 오류가 발생했습니다.");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f0f9ff]">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl">
        <h1 className="text-3xl font-bold text-center text-slate-900 mb-8">회원가입</h1>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">이메일</label>
            <div className="flex gap-2">
              <Input 
                name="email" 
                value={form.email} 
                onChange={handleChange} 
                placeholder="example@email.com" 
              />
              {/* 중복 체크 버튼: 별도 API가 있다면 활성화 */}
              <Button variant="outline" className="shrink-0" onClick={handleCheckEmailDuplicate}>중복 확인</Button>
            </div>
            {isEmailDuplicateChecked && (
              <p className="text-xs text-blue-500 ml-1 font-medium">
                중복 확인이 완료되었습니다.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">닉네임</label>
            <div className="flex gap-2">
              <Input 
                name="nickname" 
                value={form.nickname} 
                onChange={handleChange} 
                placeholder="사용할 닉네임" 
              />
              <Button variant="outline" className="shrink-0" onClick={handleCheckNicknameDuplicate}>중복 확인</Button>
            </div>
            {isNicknameDuplicateChecked && (
              <p className="text-xs text-blue-500 ml-1 font-medium">
                중복 확인이 완료되었습니다.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">비밀번호</label>
            <Input 
              name="password" 
              type="password" 
              value={form.password} 
              onChange={handleChange} 
              placeholder="비밀번호 입력" 
            />
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <Button onClick={handleSignup} className="w-full mt-6" size="large">
            가입하기
          </Button>
        </div>
      </div>
    </div>
  );
}