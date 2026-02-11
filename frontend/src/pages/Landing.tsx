import { useState } from "react";
import { useSessionStore } from "@/stores/useSessionStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { Camera, LogIn, Users, Wand2, Palette, Share2, Sparkles } from "lucide-react";
import LandingHeader from "@/components/common/LandingHeader";
import JoinRoomModal from "@/components/modals/JoinRoomModal";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { useUIStore } from "@/stores/uiStore";

// 재사용 가능한 기능 소개 섹션 컴포넌트
const FeatureSection = ({
  title,
  subtitle,
  description,
  icon: Icon,
  align = "left",
  delay = 0,
}: {
  title: string;
  subtitle: string;
  description: React.ReactNode;
  icon: any;
  align?: "left" | "right";
  delay?: number;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.8, delay, ease: "easeOut" }}
      className={`relative mx-auto max-w-5xl rounded-[3rem] border border-white/60 bg-white/30 p-10 shadow-xl shadow-sky-200/5 backdrop-blur-2xl md:p-16 ${
        align === "right" ? "md:text-right" : "md:text-left"
      }`}
    >
      <div className={`flex flex-col gap-6 md:flex-row ${align === "right" ? "md:flex-row-reverse" : ""}`}>
        {/* 아이콘 영역 */}
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/50 shadow-inner ring-1 ring-white/60">
          <Icon size={40} className="text-sky-500" strokeWidth={1.5} />
        </div>

        {/* 텍스트 영역 */}
        <div className="flex flex-col justify-center">
          <span className="mb-3 block text-xs font-bold uppercase tracking-[0.3em] text-sky-600">
            {subtitle}
          </span>
          <h3 className="mb-4 text-3xl font-light leading-tight text-slate-900 md:text-4xl">
            {title}
          </h3>
          <div className="text-lg font-normal leading-relaxed text-slate-600">
            {description}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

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
  const heroScale = useTransform(smoothProgress, [0, 0.15], [1, 0.9]);

  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const setSessionRoomCode = useSessionStore((s) => s.setRoomCode);

  // 로그인 UI 상태 (이메일/비밀번호)
  const { isAuthenticated, user } =
    useAuthStore();
  const { openLoginModal } = useUIStore();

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

      {/* Hero Section */}
      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6">
        <motion.div
          style={{ opacity: heroOpacity, y: heroY, scale: heroScale }}
          className="text-center"
        >
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            <span className="mb-4 block text-xs font-bold uppercase tracking-[0.6em] text-sky-600">
              NO Limit, Connection
            </span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: "circOut" }}
            className="mb-8 text-[10vw] font-extralight leading-none tracking-tighter text-slate-900 md:text-[6vw]"
          >
            Re:meet
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="text-base font-medium tracking-[0.1em] text-slate-500 md:text-lg"
          >
            거리를 넘어, 가장 나다운 모습으로 만나는 AI 포토부스
          </motion.p>
        </motion.div>

        {/* 스크롤 유도 아이콘 */}
        <motion.div
          style={{ opacity: heroOpacity }}
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-32 left-1/2 -translate-x-1/2 text-slate-400"
        >
          <div className="h-12 w-[1px] bg-gradient-to-b from-slate-300 to-transparent mx-auto" />
        </motion.div>
      </section>

      {/* Contents Section */}
      <div className="relative z-30 flex flex-col gap-12 px-6 pb-60 md:gap-24 md:px-12">
        
        {/* Feature 1: Connection */}
        <FeatureSection
          icon={Users}
          title="공간을 초월하는 만남"
          subtitle="Real-time Connection"
          description={
            <>
              서로 다른 공간에 있어도 괜찮아요.<br/>
              <strong className="font-semibold text-slate-800">초저지연 WebRTC 기술</strong>로 
              마치 옆에 있는 것처럼 생생하게 대화하며 촬영하세요.
            </>
          }
          align="left"
        />

        {/* Feature 2: AI Technology */}
        <FeatureSection
          icon={Wand2}
          title="상상을 현실로 만드는 AI"
          subtitle="AI Enhancement"
          description={
            <>
              단순한 합성이 아닙니다.<br/>
              <strong className="font-semibold text-slate-800">AI 배경 제거와 화질 개선 기술</strong>이
              여러분의 모습을 가장 돋보이게 만들어줍니다.
            </>
          }
          align="right"
        />

        {/* Feature 3: Decoration */}
        <FeatureSection
          icon={Palette}
          title="나만의 감성으로 꾸미기"
          subtitle="Custom Decoration"
          description={
            <>
              촬영 후에는 스티커와 펜으로 자유롭게 꾸며보세요.<br/>
              친구들과 함께 만든 추억을 <strong className="font-semibold text-slate-800">더 특별한 네 컷 사진</strong>으로 완성할 수 있습니다.
            </>
          }
          align="left"
        />

        {/* Feature 4: Memory */}
        <FeatureSection
          icon={Sparkles}
          title="소중한 순간의 기록"
          subtitle="Keep Your Moment"
          description={
            <>
              완성된 사진은 고화질로 저장하고 언제든 꺼내볼 수 있어요.<br/>
              잊지 못할 지금 이 순간을 Re:meet과 함께 영원히 간직하세요.
            </>
          }
          align="right"
        />

      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-12 left-0 z-50 flex w-full justify-center px-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <motion.button
            onClick={() => {
              if (!isAuthenticated) {
                openLoginModal();
                return;
              }
              navigate("/pre-photo/select-ai");
            }}
            whileHover={{
              scale: 1.05,
              y: -5,
              backgroundColor: "rgba(255, 255, 255, 0.4)",
            }}
            whileTap={{ scale: 0.98 }}
            className="group flex min-w-[200px] items-center justify-center gap-3 rounded-full border border-white/60 bg-white/20 px-8 py-4 shadow-[0_8px_32px_0_rgba(31,38,135,0.15)] backdrop-blur-xl transition-all"
          >
            <Camera
              size={20}
              className="text-slate-600 transition-colors group-hover:text-sky-600"
            />
            <span className="text-sm font-bold uppercase tracking-widest text-slate-700 group-hover:text-slate-900">
              사진 찍기
            </span>
          </motion.button>

          <motion.button
            onClick={() => {
              if (!isAuthenticated) {
                openLoginModal();
                return;
              }
              setIsJoinModalOpen(true);
            }}
            whileHover={{
              scale: 1.05,
              y: -5,
              backgroundColor: "rgba(255, 255, 255, 0.4)",
            }}
            whileTap={{ scale: 0.98 }}
            className="group flex min-w-[200px] items-center justify-center gap-3 rounded-full border border-white/60 bg-white/20 px-8 py-4 shadow-[0_8px_32px_0_rgba(31,38,135,0.15)] backdrop-blur-xl transition-all"
          >
            <LogIn
              size={20}
              className="text-slate-600 transition-colors group-hover:text-sky-600"
            />
            <span className="text-sm font-bold uppercase tracking-widest text-slate-700 group-hover:text-slate-900">
              방 코드 입장
            </span>
          </motion.button>
        </div>
      </div>

      <JoinRoomModal
        isOpen={isJoinModalOpen}
        onClose={() => {
          setIsJoinModalOpen(false);
          setRoomCode("");
        }}
        value={roomCode}
        onChange={setRoomCode}
        onConfirm={async () => {
          const trimmedCode = roomCode.trim();
          if (!trimmedCode) return;
          if (!isAuthenticated || !user) {
            openLoginModal();
            return;
          }
          try {
            setSessionRoomCode(trimmedCode);
            await joinRoom(trimmedCode, user.id, user.nickname);
            setIsJoinModalOpen(false);
            setRoomCode("");
            navigate("/pre-photo/waiting-room");
          } catch (err: any) {
            alert(err?.message || "방 입장에 실패했습니다.");
          }
        }}
      />

      <footer className="relative z-30 py-12 text-center text-[10px] font-medium uppercase tracking-[0.3em] text-slate-400/60">
        © 2026 re:meet studio. All rights reserved.
      </footer>
    </div>
  );
}