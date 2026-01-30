import { Pencil, RotateCcw } from "lucide-react";
import { Palette } from "lucide-react";
import type { DrawingOptions } from "@/hooks/usePhotoEditor";
import { useState, useRef, useEffect } from "react";
import { CustomColorPicker } from "./CustomColorPicker";

interface DrawingToolbarProps {
  isDrawingMode: boolean;
  onToggleDrawing: (enabled: boolean) => void;
  drawingOptions: DrawingOptions;
  onDrawingOptionsChange: (options: Partial<DrawingOptions>) => void;
  onUndo: () => void;
  onDelete?: () => void;
}

const colors = [
  "#000000", // 검정
  "#FFFFFF", // 흰색
  "#f3f9ff",
  "#abc8ff",
  "#7f9dd1",
  "#5473a5",
  "#284d7b",
  "#002953",
];

const strokeWidths = [2, 5, 10, 15];

export const DrawingToolbar = ({
  isDrawingMode,
  onToggleDrawing,
  drawingOptions,
  onDrawingOptionsChange,
  onUndo,
}: DrawingToolbarProps) => {
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // 바깥 클릭 시 팝업 닫기
  useEffect(() => {
    if (!showPicker) return;
    const handleClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showPicker]);

  return (
    <div className="bg-gray-700 rounded-lg p-4 h-full flex flex-col relative">
      {/* 그림 그리기 헤더 */}
      <div className="flex items-center justify-between">
        <h3 className="text-white text-lg font-semibold">그림 그리기</h3>
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (!isDrawingMode) {
                onToggleDrawing(true);
              } else {
                onToggleDrawing(false);
              }
            }}
            className={`
              p-2 rounded-lg transition-all duration-200
              ${isDrawingMode ? "bg-blue-500 text-white" : "bg-gray-600 text-gray-300 hover:bg-gray-500"}
            `}
            title={isDrawingMode ? "그리기 모드 끄기" : "연필 모드 켜기"}
          >
            <Pencil size={20} />
          </button>
          <button
            onClick={onUndo}
            className="p-2 rounded-lg transition-all duration-200 bg-gray-600 text-gray-300 hover:bg-gray-500"
            title="되돌리기"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </div>

      {/* 색상 선택 및 선 굵기 전체를 flex-1로 감싸서 스크롤 가능하게 */}
      <div className="flex-1 flex flex-col space-y-6 overflow-y-auto min-h-0 mt-6">
        {/* 색상 선택 */}
        <div>
          <p className="text-white text-sm mb-3">색상</p>
          <div className="grid grid-cols-4 gap-2">
            {/* 커스텀 컬러(컬러 피커) 버튼을 첫 번째로 */}
            <button
              key="custom-color"
              onClick={() => setShowPicker((prev) => !prev)}
              className={`
                aspect-square rounded-xl transition-all duration-200 relative
                ${
                  colors.includes(drawingOptions.color)
                    ? "hover:scale-105"
                    : "ring-2 ring-white scale-95"
                }
              `}
              style={{ backgroundColor: drawingOptions.color }}
              title={drawingOptions.color}
            >
              <span className="absolute right-1 top-1 bg-white/80 rounded-full p-0.5 flex items-center justify-center">
                <Palette size={16} className="text-gray-700" />
              </span>
            </button>
            {/* 나머지 프리셋 컬러 버튼들 */}
            {colors.slice(0, colors.length - 1).map((color) => (
              <button
                key={color}
                onClick={() => {
                  onDrawingOptionsChange({ color });
                  setShowPicker(false);
                }}
                className={`
                  aspect-square rounded-xl transition-all duration-200
                  ${
                    drawingOptions.color === color
                      ? "ring-2 ring-white scale-95"
                      : "hover:scale-105"
                  }
                `}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
          {/* 컬러 피커 팝업 */}
          {showPicker && (
            <div
              ref={pickerRef}
              className="absolute left-0 mt-2"
              style={{ top: 180, zIndex: 9999 }}
            >
              <CustomColorPicker
                color={drawingOptions.color}
                onChange={(newColor) =>
                  onDrawingOptionsChange({ color: newColor })
                }
              />
            </div>
          )}
        </div>

        {/* 선 굵기 */}
        <div>
          <p className="text-white text-sm mb-3">선 굵기</p>
          <div className="grid grid-cols-4 gap-2">
            {strokeWidths.map((width) => (
              <button
                key={width}
                onClick={() => onDrawingOptionsChange({ width })}
                className={`
                  aspect-square rounded-xl bg-gray-200
                  flex items-center justify-center
                  transition-all duration-200
                  ${
                    drawingOptions.width === width
                      ? "ring-2 ring-blue-500 scale-95"
                      : "hover:bg-gray-300 hover:scale-105"
                  }
                `}
              >
                <div
                  className="rounded-full bg-black"
                  style={{
                    width: `${width * 2}px`,
                    height: `${width * 2}px`,
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
