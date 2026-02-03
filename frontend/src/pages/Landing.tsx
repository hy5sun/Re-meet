import { useState } from "react";
import { useSessionStore } from "@/stores/useSessionStore";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { useAuthStore } from "@/stores/useAuthStore";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { Camera, LogIn } from "lucide-react";
import LandingHeader from "@/components/common/LandingHeader";
import JoinRoomModal from "@/components/modals/JoinRoomModal";
import { useWebRTCStore } from "@/stores/useWebRTCStore";

export default function Landing() {
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const contentBlur = useTransform(smoothProgress, [0, 0.15], [30, 0]);
  const contentOpacity = useTransform(smoothProgress, [0, 0.15], [0.4, 1]);
  const heroOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);
  const heroY = useTransform(smoothProgress, [0, 0.1], [0, -40]);

  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const setSessionRoomCode = useSessionStore((s) => s.setRoomCode);

  // 로그인 UI 상태 (이메일/비밀번호)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { isAuthenticated, user, login, logout, isLoading, error } =
    useAuthStore();
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setLoginError("이메일과 비밀번호를 입력하세요");
      return;
    }
    setLoginError(null);
    try {
      await login(email.trim(), password);
      setEmail("");
      setPassword("");
    } catch (err: any) {
      setLoginError(err?.response?.data?.message || error || "로그인 실패");
    }
  };

  const handleLogout = () => {
    logout();
  };

  const { joinRoom } = useWebRTCStore();

  return (
    <div className="relative min-h-[250vh] overflow-x-hidden bg-[#f0f9ff] text-slate-900">
      <div
        className="pointer-events-none fixed inset-0 z-60 opacity-[0.018] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
        }}
      />

      <motion.div
        animate={{
          filter: [
            "blur(0px) saturate(1.0) contrast(1.0)",
            "blur(0px) saturate(1.8) contrast(1.1)",
            "blur(0px) saturate(1.0) contrast(1.0)",
          ],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
      >
        <motion.div
          animate={{ x: [-80, 80, -80], y: [-40, 40, -40], scale: [1, 1.2, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-[50vw] w-[50vw] rounded-full blur-[60px]"
          style={{
            background:
              "radial-gradient(circle at center, #0ea5e9 0%, #7dd3fc 40%, transparent 70%)",
            opacity: 0.8,
            mixBlendMode: "hard-light",
          }}
        />
        <motion.div
          animate={{
            x: [60, -60, 60],
            y: [50, -50, 50],
            scale: [1.1, 0.9, 1.1],
          }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-[60vw] w-[60vw] rounded-full blur-[80px]"
          style={{
            background: "radial-gradient(circle, #38bdf8 0%, transparent 65%)",
            opacity: 0.6,
            mixBlendMode: "plus-lighter",
          }}
        />
        <motion.div
          animate={{ scale: [0.8, 1.1, 0.8], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-[80vw] w-[80vw] rounded-full blur-[50px]"
          style={{
            background: "radial-gradient(circle, #ffffff 0%, transparent 60%)",
            opacity: 0.5,
          }}
        />
      </motion.div>

      <LandingHeader />

      <section className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
        <motion.div
          style={{ opacity: heroOpacity, y: heroY }}
          className="text-center"
        >
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.5em] text-sky-600">
            NO Limit,
          </span>
          <h1 className="mb-8 text-[8vw] font-extralight leading-none tracking-tighter text-slate-900 md:text-[5vw]">
            Re:meet
          </h1>
          <p className="text-sm font-medium tracking-wide text-slate-500">
            어디에 있든지 함께, AI 포토부스
          </p>
        </motion.div>
      </section>

      <div className="relative z-30 px-6 pb-40 pt-[85vh]">
        <motion.div
          style={{
            filter: useTransform(contentBlur, (v) => `blur(${v}px)`),
            opacity: contentOpacity,
          }}
          className="mx-auto max-w-4xl rounded-[4rem] border border-white/80 bg-white/40 p-16 shadow-2xl shadow-sky-300/10 backdrop-blur-3xl md:p-24"
        >
          <span className="mb-8 block text-xs font-bold uppercase tracking-[0.3em] text-sky-500">
            Vivid Atmosphere
          </span>
          <h2 className="mb-6 text-4xl font-extralight leading-tight text-slate-900 md:text-5xl">
            지금 이 순간을 더 특별하게,
            <br />
            <strong>우리만의 컷을 남겨요</strong>
          </h2>
          <p className="mb-12 max-w-2xl text-lg font-normal leading-relaxed text-slate-600">
            간단한 준비만 하면 바로 시작할 수 있어요.
            <br />
            혼자 찍기, 함께 찍기 모두 자연스럽게 이어집니다.
          </p>

          <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-3xl border border-white/60 bg-linear-to-tr from-sky-400/20 to-white/50">
            <span className="pl-[1.5em] text-xs font-bold uppercase tracking-[1.5em] text-sky-400">
              Deep Sky Fluid
            </span>
          </div>
        </motion.div>
      </div>

      <div className="fixed bottom-12 left-0 z-50 flex w-full justify-center px-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          {/* 로그인 UI */}
          {!isAuthenticated ? (
            <div className="flex flex-col sm:flex-row items-center gap-2 bg-white/60 rounded-2xl px-6 py-4 shadow-lg border border-white/70">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLogin();
                }}
                placeholder="이메일 입력"
                className="min-w-30"
                disabled={isLoading}
                error={loginError || undefined}
                style={{ maxWidth: 180 }}
              />
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLogin();
                }}
                placeholder="비밀번호 입력"
                className="min-w-30"
                disabled={isLoading}
                error={loginError || undefined}
                style={{ maxWidth: 180 }}
              />
              <Button
                onClick={handleLogin}
                disabled={isLoading || !email.trim() || !password.trim()}
                variant="primary"
                className="ml-0 sm:ml-2"
              >
                로그인
              </Button>
              {/* 로그인 성공 시 닉네임 표시 */}
              {user?.nickname && (
                <span className="ml-4 text-sky-700 font-bold">
                  닉네임: {user.nickname}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-white/60 rounded-2xl px-6 py-4 shadow-lg border border-white/70">
              <span className="font-bold text-sky-700 text-base">
                {user?.nickname} 님
              </span>
              <Button onClick={handleLogout} variant="outline">
                로그아웃
              </Button>
            </div>
          )}

          {/* 기존 주요 버튼들 */}
          <motion.button
            onClick={() => {
              if (!isAuthenticated) {
                alert("로그인이 필요합니다.");
                return;
              }
              navigate("/pre-photo/select-ai");
            }}
            whileHover={{
              scale: 1.05,
              y: -8,
              backgroundColor: "rgba(255, 255, 255, 0.25)",
              borderColor: "rgba(255, 255, 255, 0.9)",
              boxShadow: "0 40px 70px -20px rgba(15, 23, 42, 0.3)",
            }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "tween", duration: 0.15 }}
            className="group flex items-center gap-4 rounded-full border border-white/40 border-t-white/70 bg-white/15 px-10 py-4 shadow-[0_12px_24px_-6px_rgba(15,23,42,0.2)] backdrop-blur-2xl backdrop-saturate-[1.3]"
            style={{
              boxShadow:
                "0 10px 48px -20px rgba(15, 23, 42, 0.3), inset 0 1px 2px rgba(255, 255, 255, 0.5)",
            }}
          >
            <Camera
              size={22}
              className="text-slate-900/40 transition-colors duration-200 group-hover:text-sky-600"
            />
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-slate-900/70">
              사진 찍으러 가기
            </span>
          </motion.button>

          <motion.button
            onClick={() => {
              if (!isAuthenticated) {
                alert("로그인이 필요합니다.");
                return;
              }
              setIsJoinModalOpen(true);
            }}
            whileHover={{
              scale: 1.05,
              y: -8,
              backgroundColor: "rgba(255, 255, 255, 0.25)",
              borderColor: "rgba(255, 255, 255, 0.9)",
              boxShadow: "0 40px 70px -20px rgba(15, 23, 42, 0.3)",
            }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "tween", duration: 0.15 }}
            className="group flex items-center gap-4 rounded-full border border-white/40 border-t-white/70 bg-white/15 px-10 py-4 shadow-[0_12px_24px_-6px_rgba(15,23,42,0.2)] backdrop-blur-2xl backdrop-saturate-[1.3]"
            style={{
              boxShadow:
                "0 10px 48px -20px rgba(15, 23, 42, 0.3), inset 0 1px 2px rgba(255, 255, 255, 0.5)",
            }}
          >
            <LogIn
              size={22}
              className="text-slate-900/40 transition-colors duration-200 group-hover:text-sky-600"
            />
            <span className="text-sm font-bold uppercase tracking-[0.2em] text-slate-900/70">
              방 입장하기
            </span>
          </motion.button>
        </div>
      </div>

      <JoinRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => {
          setIsJoinModalOpen(false);
          setRoomCode(""); // 모달 닫을 때 입력값 초기화
        }}
        value={roomCode}
        onChange={setRoomCode}
        onConfirm={async () => {
          // 방 입장 로직 연결
          const trimmedCode = roomCode.trim();
          if (!trimmedCode) return;
          if (!isAuthenticated || !user) {
            alert("로그인이 필요합니다.");
            return;
          }
          try {
            setSessionRoomCode(trimmedCode); // store에 방 코드 저장
            await joinRoom(trimmedCode, user.id, user.nickname);
            setIsJoinModalOpen(false);
            setRoomCode("");
            navigate("/pre-photo/waiting-room");
          } catch (err: any) {
            alert(err?.message || "방 입장에 실패했습니다.");
          }
        }}
      />

      <footer className="relative z-30 py-20 text-center text-xs uppercase tracking-[0.4em] text-slate-300">
        © 2026 re:meet studio
      </footer>
    </div>
  );
}
