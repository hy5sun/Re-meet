import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    children, 
    variant = 'primary', 
    size = 'md', 
    fullWidth = false, 
    isLoading = false, 
    className, 
    disabled,
    ...props 
  }, ref) => {
    
    const baseStyles = "inline-flex items-center justify-center font-bold transition-all duration-300 rounded-2xl active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
    
    const variants = {
      // Primary: 맑은 하늘색 그라데이션 느낌 or 단색 + 부드러운 그림자
      primary: "bg-sky-500 hover:bg-sky-400 text-white shadow-lg shadow-sky-500/30 border border-transparent",
      // Secondary: 흰색 베이스에 은은한 틴트
      secondary: "bg-white hover:bg-sky-50 text-zinc-600 shadow-md shadow-slate-200/50 border border-slate-100",
      outline: "bg-transparent border-2 border-slate-200 text-slate-600 hover:border-sky-400 hover:text-sky-500",
      ghost: "bg-transparent text-slate-500 hover:bg-slate-100/50 hover:text-slate-700",
      danger: "bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/30",
    };

    const sizes = {
      sm: "text-xs px-4 py-2 h-9",
      md: "text-sm px-6 py-3 h-12",
      lg: "text-base px-8 py-4 h-14",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {isLoading ? (
          <div className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span>로딩 중...</span>
          </div>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;