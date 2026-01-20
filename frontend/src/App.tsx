 function App() {
  return (
    // 1. 전체 화면 중앙 정렬 및 배경색 테스트
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      
      // 2. 카드 UI: 테두리(border), 그림자(shadow), 패딩(p) 테스트
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        
        {/* 상단 뱃지 */}
        <div className="mb-6 inline-block rounded-full bg-sky-500/10 px-3 py-1 text-xs font-bold tracking-wider text-sky-400 uppercase">
          Setup Success
        </div>

        {/* 타이틀: 폰트 굵기(font-black), 글자 크기(text-4xl) 테스트 */}
        <h1 className="text-4xl font-black text-white">
          Tailwind <span className="text-sky-500 font-extrabold font-serif italic">v4</span>
        </h1>
        
        <p className="mt-4 leading-relaxed text-zinc-400">
          스타일이 정상적으로 보인다면 <br />
          <strong className="text-zinc-200">배경은 어둡고 글자는 선명하게</strong> 보일 것입니다.
        </p>

        {/* 버튼: 호버 효과(hover), 전환 애니메이션(transition) 테스트 */}
        <button className="group mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-4 font-bold text-white transition-all hover:bg-sky-500 active:scale-95">
          <span>세팅 확인 완료</span>
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </button>

        <div className="mt-6 flex justify-between border-t border-zinc-800 pt-6 text-sm text-zinc-500">
          <span>TypeScript</span>
          <span>Vite</span>
          <span>React</span>
        </div>
      </div>
    </div>
  );
}

export default App;