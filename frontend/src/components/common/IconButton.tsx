import type { ButtonHTMLAttributes, ReactNode } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

const IconButton = ({ children, className, ...props }: IconButtonProps) => {
  return (
    <button
      className={`p-2 rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default IconButton;