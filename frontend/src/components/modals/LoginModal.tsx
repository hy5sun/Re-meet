import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUIStore } from "@/stores/uiStore";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";

export default function LoginModal() {
  const { isLoginModalOpen, closeLoginModal } = useUIStore();
  const { login, isLoading } = useAuthStore();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // 배경 스크롤 방지 로직
  useEffect(() => {
    if (isLoginModalOpen) {
      // 모달이 열릴 때 스크롤 막기
      document.body.style.overflow = "hidden";
    } else {
      // 모달이 닫힐 때 스크롤 복구
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isLoginModalOpen]);

  if (!isLoginModalOpen) return null;

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    setError(null);
    try {
      await login(email, password);
      // 로그인 성공 시 모달 닫기 및 초기화
      setEmail("");
      setPassword("");
      closeLoginModal();
      alert("로그인에 성공했습니다\nRe:meet 이용을 환영합니다")
    } catch (err: any) {
      setError(err?.response?.data?.message || "로그인에 실패했습니다.");
    }
  };

  

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div className="relative w-full max-w-sm rounded-3xl bg-white/90 p-8 shadow-2xl backdrop-blur-md">
        <button
          onClick={closeLoginModal}
          className="absolute right-6 top-6 text-slate-400 hover:text-slate-600"
        >
          <X size={24} />
        </button>

        <h2 className="mb-8 text-center text-2xl font-bold text-slate-800">로그인</h2>

        <div className="flex flex-col gap-4">
          <Input
            type="email"
            placeholder="이메일"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
          />
          <Input
            type="password"
            placeholder="비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            disabled={isLoading}
          />
          
          {/* 에러 메시지 */}
          {error && <p className="text-sm text-red-500 text-center">{error}</p>}

          {/* 회원가입 버튼 (왼쪽 정렬) */}
          <div className="flex justify-start">
            <Link 
              to="/signup" 
              onClick={closeLoginModal}
              className="text-sm text-sky-600 underline hover:text-sky-800"
            >
              회원가입
            </Link>
          </div>

          <Button onClick={handleLogin} disabled={isLoading} className="w-full mt-2">
            {isLoading ? "로그인 중..." : "로그인하기"}
          </Button>
        </div>
      </div>
    </div>
  );
}