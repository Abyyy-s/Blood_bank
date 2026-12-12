import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { ButtonVariant, ButtonSize } from "./Button";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string; // Explicitly mandatory for accessibility
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon: React.ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      isLoading = false,
      icon,
      disabled,
      "aria-label": ariaLabel,
      type = "button",
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-body transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arterial-crimson focus-visible:ring-offset-2 focus-visible:ring-offset-quartz disabled:opacity-40 disabled:pointer-events-none rounded cursor-pointer";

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
      sm: "w-11 h-11 sm:w-8 sm:h-8 text-xs p-1.5",
      md: "w-12 h-12 sm:w-10 sm:h-10 text-sm p-2",
      lg: "w-12 h-12 text-base p-2.5",
    };

    return (
      <button
        ref={ref}
        type={type}
        aria-label={ariaLabel}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current" aria-hidden="true" />
        ) : (
          <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>
        )}
      </button>
    );
  }
);

IconButton.displayName = "IconButton";
