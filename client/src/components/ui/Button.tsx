import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "destructive"
  | "ghost"
  | "laser";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-body font-medium transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arterial-crimson focus-visible:ring-offset-2 focus-visible:ring-offset-quartz disabled:opacity-40 disabled:pointer-events-none rounded-lg cursor-pointer tracking-normal";

    const variantStyles: Record<ButtonVariant, string> = {
      primary:
        "bg-arterial-crimson text-white hover:bg-[#b01424] active:bg-[#99111f] border border-arterial-crimson shadow-sm",
      secondary:
        "bg-chamber text-primary-text hover:bg-stone-100 active:bg-stone-200 border border-structural-line",
      outline:
        "bg-transparent text-primary-text hover:bg-stone-100 hover:text-arterial-crimson active:bg-structural-line border border-structural-line",
      destructive:
        "bg-[#7f1d1d] text-white hover:bg-[#991b1b] active:bg-[#b91c1c] border border-red-700",
      ghost:
        "bg-transparent text-secondary-text hover:text-primary-text hover:bg-chamber border border-transparent",
      laser:
        "bg-laser-emerald text-white hover:bg-[#047857] active:bg-[#065f46] border border-laser-emerald shadow-sm",
    };

    const sizeStyles: Record<ButtonSize, string> = {
      sm: "text-xs px-3 py-1.5 min-h-[44px] sm:min-h-[40px] gap-1.5",
      md: "text-sm px-4 py-2 min-h-[48px] sm:min-h-[40px] gap-2",
      lg: "text-base px-6 py-2.5 min-h-[48px] gap-2.5",
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current" aria-hidden="true" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
