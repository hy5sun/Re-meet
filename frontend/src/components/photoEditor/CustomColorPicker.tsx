import React from "react";
import { HexColorPicker } from "react-colorful";

interface Props {
  color: string;
  onChange: (color: string) => void;
}

const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return { r, g, b };
};

export const CustomColorPicker = ({ color, onChange }: Props) => {
  const rgb = hexToRgb(color);
  return (
    <div className="flex p-4 bg-[#2C3437] rounded-lg shadow-xl gap-4 border border-gray-700">
      {/* 왼쪽: 피커 영역 */}
      <div className="custom-picker">
        <HexColorPicker color={color} onChange={onChange} />
      </div>
      {/* 오른쪽: RGB 및 HEX 입력 정보 */}
      <div className="flex flex-col gap-2 justify-between">
        {["R", "G", "B"].map((label) => (
          <div key={label} className="flex items-center gap-3">
            <span className="text-gray-400 w-4 font-bold">{label}</span>
            <div className="bg-[#1F2527] border border-gray-600 px-3 py-1 rounded text-white text-center w-20">
              {label === "R" ? rgb.r : label === "G" ? rgb.g : rgb.b}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-3">
          <span className="text-gray-400 w-4 font-bold">#</span>
          <div className="bg-[#1F2527] border border-gray-600 px-3 py-1 rounded text-white text-center w-20 uppercase font-mono text-sm">
            {color.replace("#", "")}
          </div>
        </div>
      </div>
      <style>{`
        .custom-picker .react-colorful { width: 240px; height: 220px; }
        .custom-picker .react-colorful__hue { order: -1; width: 240px; height: 10px; border-radius: 8px; margin-right: 20px; margin-bottom: 5px; }
        .custom-picker .react-colorful__saturation { border-radius: 4px; }
      `}</style>
    </div>
  );
};
