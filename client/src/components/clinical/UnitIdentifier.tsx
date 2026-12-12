import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface UnitIdentifierProps
  extends React.HTMLAttributes<HTMLDivElement> {
  unitId: string;
  bloodGroup?: string;
  componentType?: string;
  isCompact?: boolean;
  showCopyButton?: boolean;
}

export function UnitIdentifier({
  unitId,
  bloodGroup,
  componentType,
  isCompact = false,
  showCopyButton = true,
  className,
  ...props
}: UnitIdentifierProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(unitId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback if clipboard API unavailable
    }
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 px-3 py-1.5 rounded border border-structural-line bg-chamber font-mono text-xs select-none",
        isCompact && "px-2 py-1 text-[11px] gap-1.5",
        className
      )}
      {...props}
    >
      {/* Barcode Graphic Glyph */}
      <div className="flex items-center gap-[2px] h-3.5 opacity-60" aria-hidden="true">
        <div className="w-[1.5px] h-full bg-primary-text" />
        <div className="w-[1px] h-full bg-primary-text" />
        <div className="w-[2px] h-full bg-primary-text" />
        <div className="w-[1px] h-full bg-primary-text" />
        <div className="w-[1.5px] h-full bg-primary-text" />
      </div>

      {/* Serialized Barcode String */}
      <span className="font-semibold tracking-wider text-primary-text tabular-nums">
        {unitId}
      </span>

      {/* Blood Group Tag */}
      {bloodGroup && (
        <span className="px-1.5 py-0.5 rounded bg-arterial-crimson/20 text-arterial-crimson text-[10px] font-bold border border-arterial-crimson/40">
          {bloodGroup}
        </span>
      )}

      {/* Component Type Tag */}
      {componentType && (
        <span className="text-[10px] text-secondary-text uppercase tracking-wider">
          {componentType}
        </span>
      )}

      {/* Tactile Copy Action */}
      {showCopyButton && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied unit barcode" : `Copy unit barcode ${unitId}`}
          className="ml-1 text-secondary-text hover:text-primary-text transition-colors p-1 rounded hover:bg-quartz focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-arterial-crimson cursor-pointer"
        >
          {copied ? (
            <Check className="w-3 h-3 text-laser-emerald" aria-hidden="true" />
          ) : (
            <Copy className="w-3 h-3" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
