import type { InputHTMLAttributes } from "react";
import { clsx } from "clsx";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

const Input = ({ 
  label, 
  error, 
  helperText, 
  className, 
  id, 
  ...props 
}: InputProps) => {
  return (
    <div className="w-full space-y-2 text-left">
      {/* Label: 선과 점을 지양하는 깔끔한 텍스트 스타일 */}
      {label && (
        <label 
          htmlFor={id} 
          className="block text-sm font-bold text-zinc-700 ml-1"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={id}
          className={clsx(
            "w-full bg-zinc-50 border-2 rounded-xl p-4 text-zinc-900 outline-none transition-all",
            "placeholder:text-zinc-400",
            // 상태별 스타일: 기본 / 포커스 / 에러
            error 
              ? "border-red-500 focus:ring-2 focus:ring-red-500/20" 
              : "border-transparent focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10",
            className
          )}
          {...props}
        />
      </div>

      {/* Error or Helper Text */}
      {error ? (
        <p className="text-xs text-red-500 ml-1 font-medium animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-zinc-400 ml-1">
          {helperText}
        </p>
      ) : null}
    </div>
  );
};

export default Input;