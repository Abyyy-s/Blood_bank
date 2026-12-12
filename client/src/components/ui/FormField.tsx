import React, { useId } from "react";
import { Label } from "./Label";
import { cn } from "@/lib/cn";

export interface FormFieldProps {
  label?: string;
  isRequired?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  children:
    | React.ReactNode
    | ((fieldProps: {
        id: string;
        hasError: boolean;
        "aria-describedby"?: string;
      }) => React.ReactNode);
}

export function FormField({
  label,
  isRequired,
  required,
  error,
  helperText,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  const isMandatory = isRequired ?? required;
  const hasError = Boolean(error);
  const describedBy = [
    hasError ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-1.5 w-full", className)}>
      {label && (
        <Label htmlFor={id} isRequired={isMandatory}>
          {label}
        </Label>
      )}
      {typeof children === "function"
        ? children({
            id,
            hasError,
            "aria-describedby": describedBy || undefined,
          })
        : children}
      {helperText && !error && (
        <p id={helperId} className="text-xs font-body text-secondary-text">
          {helperText}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-body font-medium text-arterial-crimson flex items-center gap-1 mt-1"
        >
          {error}
        </p>
      )}
    </div>
  );
}
