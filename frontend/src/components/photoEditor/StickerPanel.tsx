import { Canvas } from "fabric";
import { addTextSticker } from "../../utils/photoEditor/stickerHelpers";

interface StickerPanelProps {
  canvas: Canvas | null;
}

// 스티커 데이터 (실제로는 이미지 URL을 사용)
const stickerImages = [
  { id: 1, emoji: "❤️" },
  { id: 2, emoji: "🧡" },
  { id: 3, emoji: "💛" },
  { id: 4, emoji: "💚" },
  { id: 5, emoji: "💙" },
  { id: 6, emoji: "💜" },
  { id: 7, emoji: "🤍" },
  { id: 8, emoji: "🖤" },
  { id: 9, emoji: "💗" },
  { id: 10, emoji: "💓" },
  { id: 11, emoji: "💕" },
  { id: 12, emoji: "💖" },
  { id: 13, emoji: "🫶🏻" },
  { id: 14, emoji: "💭" },
  { id: 15, emoji: "🗯️" },
  { id: 16, emoji: "🗨️" },
  { id: 17, emoji: "💬" },
  { id: 18, emoji: "🌷" },
  { id: 19, emoji: "🍓" },
  { id: 20, emoji: "🎀" },
  { id: 21, emoji: "🔥" },
  { id: 22, emoji: "✨" },
  { id: 23, emoji: "🌟" },
  { id: 24, emoji: "💫" },
  { id: 25, emoji: "🌻" },
  { id: 26, emoji: "⭐" },
  { id: 27, emoji: "🎉" },
  { id: 29, emoji: "🎵" },
  { id: 30, emoji: "💤" },
  { id: 31, emoji: "🍀" },
];

export const StickerPanel = ({ canvas }: StickerPanelProps) => {
  const handleStickerClick = (emoji: string) => {
    if (!canvas) return;
    addTextSticker(canvas, emoji, {
      fontSize: 60,
    });
  };

  return (
    <div className="bg-gray-700 rounded-lg p-4 h-full flex flex-col">
      <h3 className="text-white text-lg font-semibold mb-4">스티커 고르기</h3>
      <div className="flex-1 overflow-y-auto pr-2 pb-10">
        <div className="grid grid-cols-5 gap-3">
          {stickerImages.map((sticker) => (
            <button
              key={sticker.id}
              onClick={() => handleStickerClick(sticker.emoji)}
              className="
                aspect-square rounded-xl bg-gray-200 
                flex items-center justify-center text-3xl
                hover:bg-gray-300 transition-all duration-200
                hover:scale-105 active:scale-95
              "
            >
              {sticker.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
