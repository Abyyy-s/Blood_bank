import React, { forwardRef } from "react";
import { cn } from "@/lib/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      hasError = false,
      leftAdornment,
      rightAdornment,
      disabled,
      type = "text",
      ...props
    },
    ref
  ) => {
    return (
      <div className="relative flex items-center w-full">
        {leftAdornment && (
          <div className="absolute left-3 flex items-center pointer-events-none text-secondary-text">
            {leftAdornment}
          </div>
        )}
        <input
          ref={ref}
          type={type}
          disabled={disabled}
          aria-invalid={hasError ? "true" : undefined}
          className={cn(
            "w-full bg-quartz text-primary-text font-body text-sm rounded border border-structural-line px-3 py-2 min-h-[44px] sm:min-h-[38px] placeholder:text-secondary-text/50",
            "transition-colors duration-150 ease-out",
            "focus-visible:outline-none focus-visible:border-arterial-crimson focus-visible:ring-1 focus-visible:ring-arterial-crimson",
            "disabled:opacity-40 disabled:cursor-not-allowed disabled:bg-chamber/50",
            hasError &&
              "border-arterial-crimson focus-visible:border-arterial-crimson focus-visible:ring-arterial-crimson bg-arterial-crimson/5",
            leftAdornment && "pl-9",
            rightAdornment && "pr-9",
            className
          )}
          {...props}
        />
        {rightAdornment && (
          <div className="absolute right-3 flex items-center pointer-events-none text-secondary-text">
            {rightAdornment}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
