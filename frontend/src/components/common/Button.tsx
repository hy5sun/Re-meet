import type { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost"; // ghost 추가
  fullWidth?: boolean;
}

const Button = ({ 
  variant = "primary", 
  fullWidth = false, 
  className, 
  children, 
  ...props 
}: ButtonProps) => {
  const baseStyles = "flex items-center justify-center gap-2 rounded-xl py-3 px-6 font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20",
    secondary: "bg-zinc-700 text-zinc-200 hover:bg-zinc-600",
    outline: "border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white",
    ghost: "text-zinc-500 hover:text-zinc-800 transition-colors px-2 py-2" 
  };

  return (
    <button
      className={clsx(
        baseStyles,
        variants[variant],
        fullWidth ? "w-full" : "w-auto",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;