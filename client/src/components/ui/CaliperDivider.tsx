import React from "react";
import { cn } from "@/lib/cn";

export interface CaliperDividerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  sublabel?: string;
  showTicks?: boolean;
  orientation?: "horizontal" | "vertical";
}

export function CaliperDivider({
  label,
  sublabel,
  showTicks = false,
  orientation = "horizontal",
  className,
  ...props
}: CaliperDividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("relative flex flex-col items-center h-full my-auto", className)}
        {...props}
      >
        <div className="w-[1px] h-full bg-structural-line" />
        {showTicks && (
          <div
            className="absolute inset-y-0 flex flex-col justify-between py-2 pointer-events-none"
            aria-hidden="true"
          >
            <div className="w-1.5 h-[1px] bg-secondary-text/40 -ml-[2px]" />
            <div className="w-1.5 h-[1px] bg-secondary-text/40 -ml-[2px]" />
            <div className="w-1.5 h-[1px] bg-secondary-text/40 -ml-[2px]" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      className={cn("relative w-full my-4 flex items-center", className)}
      {...props}
    >
      <div className="grow h-[1px] bg-structural-line" />

      {(label || sublabel) && (
        <div className="shrink-0 px-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-secondary-text bg-quartz">
          {label && <span className="text-primary-text font-semibold">{label}</span>}
          {sublabel && <span className="text-secondary-text/70">{sublabel}</span>}
        </div>
      )}

      {showTicks && !label && !sublabel && (
        <div
          className="absolute inset-x-0 flex justify-between px-4 pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-[1px] h-1.5 bg-secondary-text/40 -mt-[2px]" />
          <div className="w-[1px] h-1.5 bg-secondary-text/40 -mt-[2px]" />
          <div className="w-[1px] h-1.5 bg-secondary-text/40 -mt-[2px]" />
        </div>
      )}

      {(label || sublabel) && <div className="grow h-[1px] bg-structural-line" />}
    </div>
  );
}
