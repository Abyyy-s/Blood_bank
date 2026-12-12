import React from "react";
import { Check, AlertTriangle, Lock, X, Snowflake, Circle } from "lucide-react";
import { cn } from "@/lib/cn";

export type ClinicalStatus =
  | "available"
  | "quarantined"
  | "reserved"
  | "discarded"
  | "cryo"
  | "neutral";

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: ClinicalStatus;
  label?: string;
  size?: "sm" | "md";
  showIcon?: boolean;
}

export function StatusPill({
  status,
  label,
  size = "md",
  showIcon = true,
  className,
  ...props
}: StatusPillProps) {
  const statusConfig: Record<
    ClinicalStatus,
    {
      defaultLabel: string;
      icon: React.ReactNode;
      containerClass: string;
      iconClass: string;
    }
  > = {
    available: {
      defaultLabel: "AVAILABLE / CLEARED",
      icon: <Check className="w-3 h-3" aria-hidden="true" />,
      containerClass:
        "bg-laser-emerald/10 text-laser-emerald border-laser-emerald/30",
      iconClass: "text-laser-emerald",
    },
    quarantined: {
      defaultLabel: "QUARANTINED",
      icon: <AlertTriangle className="w-3 h-3" aria-hidden="true" />,
      containerClass:
        "bg-serum-amber/10 text-serum-amber border-serum-amber/30",
      iconClass: "text-serum-amber",
    },
    reserved: {
      defaultLabel: "RESERVED / FIFO LOCKED",
      icon: <Lock className="w-3 h-3" aria-hidden="true" />,
      containerClass:
        "bg-orange-500/10 text-orange-400 border-orange-500/30",
      iconClass: "text-orange-400",
    },
    discarded: {
      defaultLabel: "DISCARDED / BREACH",
      icon: <X className="w-3 h-3" aria-hidden="true" />,
      containerClass:
        "bg-arterial-crimson/10 text-arterial-crimson border-arterial-crimson/30",
      iconClass: "text-arterial-crimson",
    },
    cryo: {
      defaultLabel: "CRYO IN TRANSIT",
      icon: <Snowflake className="w-3 h-3" aria-hidden="true" />,
      containerClass:
        "bg-cryo-cobalt/10 text-cryo-cobalt border-cryo-cobalt/30",
      iconClass: "text-cryo-cobalt",
    },
    neutral: {
      defaultLabel: "STANDBY",
      icon: <Circle className="w-2.5 h-2.5 fill-current" aria-hidden="true" />,
      containerClass:
        "bg-chamber text-secondary-text border-structural-line",
      iconClass: "text-secondary-text",
    },
  };

  const config = statusConfig[status];
  const displayLabel = label || config.defaultLabel;

  const sizeClass =
    size === "sm"
      ? "text-[10px] px-2 py-0.5 gap-1"
      : "text-xs px-2.5 py-1 gap-1.5";

  return (
    <span
      role="status"
      aria-label={`Status: ${displayLabel}`}
      className={cn(
        "inline-flex items-center font-mono font-medium uppercase tracking-wider rounded border select-none",
        config.containerClass,
        sizeClass,
        className
      )}
      {...props}
    >
      {showIcon && <span className={config.iconClass}>{config.icon}</span>}
      <span className="truncate">{displayLabel}</span>
    </span>
  );
}
