import React from "react";
import { cn } from "@/lib/cn";

export type TelemetryStatus =
  | "nominal"
  | "warning"
  | "critical"
  | "cryo"
  | "neutral";

export interface TelemetryValueProps
  extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  status?: TelemetryStatus;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
}

export function TelemetryValue({
  label,
  value,
  unit,
  subtext,
  status = "neutral",
  size = "md",
  icon,
  className,
  ...props
}: TelemetryValueProps) {
  const statusColors: Record<TelemetryStatus, { text: string; dot: string }> = {
    nominal: {
      text: "text-laser-emerald",
      dot: "bg-laser-emerald",
    },
    warning: {
      text: "text-serum-amber",
      dot: "bg-serum-amber",
    },
    critical: {
      text: "text-arterial-crimson",
      dot: "bg-arterial-crimson",
    },
    cryo: {
      text: "text-cryo-cobalt",
      dot: "bg-cryo-cobalt",
    },
    neutral: {
      text: "text-primary-text",
      dot: "bg-secondary-text/50",
    },
  };

  const valueSizes: Record<string, string> = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl sm:text-3xl",
  };

  const color = statusColors[status];

  return (
    <div
      className={cn(
        "p-3 rounded border border-structural-line bg-quartz/40 flex flex-col justify-between select-none",
        className
      )}
      {...props}
    >
      {/* Label Header */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-secondary-text truncate">
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {icon && <span className="text-secondary-text" aria-hidden="true">{icon}</span>}
          <span className={cn("w-1.5 h-1.5 rounded-full", color.dot)} aria-hidden="true" />
        </div>
      </div>

      {/* Numerical Value + Unit */}
      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
        <span className={cn("font-bold tracking-tight", valueSizes[size], color.text)}>
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-secondary-text uppercase">
            {unit}
          </span>
        )}
      </div>

      {/* Optional Clinical Subtext */}
      {subtext && (
        <div className="text-[11px] font-body text-secondary-text/80 mt-1 truncate">
          {subtext}
        </div>
      )}
    </div>
  );
}
