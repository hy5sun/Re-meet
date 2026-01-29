import React from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Menu } from 'lucide-react';

const App: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const contentBlur = useTransform(smoothProgress, [0, 0.15], [30, 0]);
  const contentOpacity = useTransform(smoothProgress, [0, 0.15], [0.4, 1]);
  const heroOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);
  const heroY = useTransform(smoothProgress, [0, 0.1], [0, -40]);

  return (
    // 배경을 너무 생파란색이 아닌, 아주 연한 미색이 섞인 하늘색으로 설정
    <div className="relative min-h-[250vh] bg-[#f2f8ff] text-slate-900 overflow-x-hidden">
      
      {/* ─── 0. 노이즈 (공기 중 먼지 같은 아주 미세한 질감) ─── */}
      <div className="fixed inset-0 z-[100] pointer-events-none opacity-[0.01]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* ─── 1. 실제 하늘의 레이어드 광원 ─── */}
      <motion.div 
        animate={{
          filter: [
            "saturate(0.9) brightness(1.0)",
            "saturate(1.3) brightness(1.05)",
            "saturate(0.9) brightness(1.0)"
          ]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center"
      >
        {/* Deep Sky: 깊은 하늘의 푸른 농도 (#3b82f6 계열보다 더 깊은 #4768ff) */}
        <motion.div 
          animate={{
            x: [-100, 100, -100],
            y: [-30, 60, -30],
            scale: [1, 1.3, 1],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-[60vw] h-[60vw] rounded-full blur-[80px]"
          style={{
            background: 'radial-gradient(circle, #5b86e5 0%, #36d1dc 40%, transparent 70%)',
            opacity: 0.35,
            mixBlendMode: 'multiply' // 깊이감을 위해 멀티플라이 살짝 활용
          }}
        />
        
        {/* Soft Cloud & Sunlight: 뭉게구름과 햇살 (화이트~크림) */}
        <motion.div 
          animate={{
            x: [80, -80, 80],
            y: [50, -50, 50],
            scale: [1.2, 0.9, 1.2],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-[70vw] h-[70vw] rounded-full blur-[60px]"
          style={{
            background: 'radial-gradient(circle, #ffffff 0%, #fffbeb 30%, transparent 70%)',
            opacity: 0.7,
            mixBlendMode: 'screen'
          }}
        />

        {/* Periwinkle Sky: 보랏빛이 살짝 도는 맑은 하늘색 */}
        <motion.div 
          animate={{
            scale: [0.9, 1.1, 0.9],
            opacity: [0.4, 0.6, 0.4]
          }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-[50vw] h-[50vw] rounded-full blur-[70px]"
          style={{
            background: 'radial-gradient(circle, #818cf8 0%, transparent 65%)',
            opacity: 0.3,
            mixBlendMode: 'soft-light'
          }}
        />
      </motion.div>

      {/* ─── 2. NAVIGATION ─── */}
      <nav className="fixed top-0 w-full px-12 py-10 flex justify-between items-center z-50">
        <div className="text-xl font-medium tracking-tighter text-slate-800/80">Re:meet</div>
        <div className="hidden md:flex gap-14 text-[10px] uppercase tracking-[0.4em] font-bold text-slate-400">
          <a href="#" className="hover:text-blue-500 transition-colors">EXPERIENCE</a>
          <a href="#" className="hover:text-blue-500 transition-colors">ARCHIVE</a>
          <a href="#" className="hover:text-blue-500 transition-colors">CONTACT</a>
        </div>
        <button className="p-2 text-slate-400"><Menu size={22} /></button>
      </nav>

      {/* ─── 3. 메인 타이틀 ─── */}
      <section className="fixed inset-0 flex items-center justify-center z-40 pointer-events-none">
        <motion.div style={{ opacity: heroOpacity, y: heroY }} className="text-center">
          <span className="text-blue-400/80 font-bold tracking-[0.5em] text-[10px] mb-6 block uppercase">Atmospheric Photo Lab</span>
          <h1 className="text-[8vw] md:text-[5vw] font-extralight tracking-tighter leading-none mb-8 text-slate-800/90">Re:meet</h1>
          <p className="text-slate-400 text-sm tracking-wide font-light italic">진짜 하늘 아래 서 있는 것처럼</p>
        </motion.div>
      </section>

      {/* ─── 4. 설명 카드 ─── */}
      <div className="relative z-30 pt-[85vh] px-6 pb-40">
        <motion.div 
          style={{ 
            filter: useTransform(contentBlur, (v) => `blur(${v}px)`),
            opacity: contentOpacity,
          }}
          className="max-w-4xl mx-auto bg-white/30 backdrop-blur-3xl border border-white/60 p-16 md:p-24 rounded-[4rem] shadow-2xl shadow-blue-900/5"
        >
          <span className="text-blue-400 text-[10px] font-bold tracking-[0.3em] uppercase mb-8 block">Natural Gradient</span>
          <h2 className="text-4xl md:text-5xl font-extralight mb-6 text-slate-800 leading-tight text-balance">
            디지털 너머의 <br /><strong className="font-medium">공기감을 기록하다</strong>
          </h2>
          <p className="text-slate-500 font-light leading-relaxed text-lg max-w-2xl mb-12">
            인위적인 사이언 컬러를 덜어내고, 실제 대기의 농도를 담았습니다. <br />
            빛이 산란되는 방식 그대로, 배경은 당신의 시선에 따라 유기적으로 흐릅니다.
          </p>
          
          <div className="relative h-48 rounded-3xl bg-white/20 flex items-center justify-center border border-white/40 overflow-hidden">
             <span className="text-blue-200 text-[9px] tracking-[2em] uppercase font-bold pl-[2em]">Atmosphere</span>
          </div>
        </motion.div>
      </div>

      <footer className="relative z-30 py-20 text-center text-[9px] tracking-[0.4em] uppercase text-slate-300">
        © 2026 re:meet studio
      </footer>
    </div>
  );
};

export default App;