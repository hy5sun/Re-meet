import { type InputHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';
// 만약 tailwind-merge를 사용 중이라면 아래 주석을 해제하고 교체하세요.
// import { twMerge } from 'tailwind-merge';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className, id, ...props }, ref) => {
    return (
      <div className="w-full space-y-2 text-left">
        {label && (
          <label
            htmlFor={id}
            className="block text-sm font-bold text-slate-600 ml-1"
          >
            {label}
          </label>
        )}

        <div className="relative group">
          <input
            ref={ref}
            id={id}
            className={clsx(
              // 기본 스타일: 둥근 모서리, 반투명 배경(Glassmorphism), 부드러운 테두리
              "w-full px-5 py-4 rounded-2xl outline-none transition-all duration-300",
              "bg-white/80 backdrop-blur-sm border-2",
              "text-slate-800 placeholder:text-slate-400",
              "hover:bg-white hover:shadow-sm",
              
              // 에러 상태와 일반 상태 분기
              error
                ? "border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-4 focus:ring-red-200"
                : "border-slate-100 focus:border-sky-400 focus:ring-4 focus:ring-sky-100",
              className
            )}
            {...props}
          />
        </div>

        {error ? (
          <p className="text-xs text-red-500 ml-2 font-medium animate-bounce-short">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-slate-400 ml-2">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;