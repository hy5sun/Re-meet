import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Send, Loader2 } from "lucide-react";

export default function PrePhotoWaitingPage() {
  const navigate = useNavigate();

  // 5초 뒤 촬영 페이지로 자동 이동 (프로토타입)
  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/booth"); // 최종 촬영 페이지로 이동
    }, 5000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center bg-gray-800 text-white p-4 overflow-hidden"
      style={{
        backgroundImage: "url(/mock/car-driving-bg.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="bg-black/50 p-8 rounded-xl text-center shadow-2xl">
        <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-400" />
        <h1 className="text-3xl font-bold mb-2">
          촬영 장소로 이동 중입니다...
        </h1>
        <p className="text-lg text-zinc-300">
          동반자와 함께 즐거운 순간을 남겨보세요!
        </p>
      </div>

      {/* AI Agent 채팅 UI (오른쪽 하단 고정) */}
      <div className="fixed bottom-5 right-5 w-96 h-125 bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl flex flex-col text-zinc-900">
        <header className="flex items-center gap-3 p-4 border-b border-zinc-200">
          <MessageCircle className="w-6 h-6 text-blue-500" />
          <h2 className="text-lg font-bold">AI 동반자와의 채팅</h2>
        </header>

        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          <div className="flex gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-200 shrink-0"></div>
            <div className="bg-blue-100 p-3 rounded-lg max-w-xs">
              <p className="text-sm">오늘은 어떤 콘셉트로 촬영해볼까?</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <div className="bg-zinc-200 p-3 rounded-lg max-w-xs">
              <p className="text-sm">밝고 재미있는 느낌으로 찍고 싶어!</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-300 shrink-0"></div>
          </div>
        </main>

        <footer className="p-3 border-t border-zinc-200">
          <div className="relative">
            <input
              type="text"
              placeholder="메시지를 입력하세요.."
              className="w-full p-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
            />
            <button className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-blue-500">
              <Send className="w-5 h-5" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
