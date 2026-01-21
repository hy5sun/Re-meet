import ModalButton from "@/components/common/ModalButton";

function App() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <div className="mb-6 inline-block rounded-full bg-sky-500/10 px-3 py-1 text-xs font-bold tracking-wider text-sky-400 uppercase">
          Setup Success
        </div>

        <h1 className="text-4xl font-black text-white">
          Tailwind{" "}
          <span className="font-serif text-sky-500 font-extrabold italic">
            v4
          </span>
        </h1>

        <p className="mt-4 leading-relaxed text-zinc-400">
          스타일이 정상적으로 보인다면 <br />
          <strong className="text-zinc-200">
            배경은 어둡고 글자는 선명하게
          </strong>{" "}
          보일 것입니다.
        </p>

        <button className="group mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-4 font-bold text-white transition-all hover:bg-sky-500 active:scale-95">
          <span>세팅 확인 완료</span>
          <span className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </button>

        <ModalButton />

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
