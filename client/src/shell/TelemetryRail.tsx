import { useState } from "react";
import { Activity, Thermometer, ShieldCheck, Wifi, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function TelemetryRail() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside
      aria-label="System Telemetry Rail"
      className={cn(
        "bg-chamber border-r border-structural-line font-mono text-xs text-secondary-text transition-all duration-150 flex flex-col justify-between select-none shrink-0",
        isCollapsed ? "w-12 p-2" : "w-64 p-4"
      )}
    >
      {/* Top Header & Collapse Toggle */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-structural-line">
          {!isCollapsed && (
            <span className="text-[11px] uppercase tracking-wider font-semibold text-primary-text flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-laser-emerald" /> Demo telemetry rail
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-secondary-text hover:text-primary-text hover:bg-quartz/60 transition-colors mx-auto cursor-pointer"
            aria-label={isCollapsed ? "Expand telemetry rail" : "Collapse telemetry rail"}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Telemetry Metrics */}
        <div className="space-y-3">
          {/* Heartbeat Pulse */}
          <div className="p-2.5 rounded bg-quartz/40 border border-structural-line flex items-center gap-3">
            <Activity className="w-4 h-4 text-arterial-crimson shrink-0 animate-pulse" />
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="text-[10px] text-secondary-text">HEMODYNAMIC PULSE</div>
                <div className="font-bold text-xs text-primary-text">60 BPM (1.0 Hz)</div>
              </div>
            )}
          </div>

          {/* Cryo Temp */}
          <div className="p-2.5 rounded bg-quartz/40 border border-structural-line flex items-center gap-3">
            <Thermometer className="w-4 h-4 text-cryo-cobalt shrink-0" />
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="text-[10px] text-secondary-text">CRYO VAULT TEMP</div>
                <div className="font-bold text-xs text-laser-emerald">3.8°C NOMINAL</div>
              </div>
            )}
          </div>

          {/* Security Authority */}
          <div className="p-2.5 rounded bg-quartz/40 border border-structural-line flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-laser-emerald shrink-0" />
            {!isCollapsed && (
              <div className="overflow-hidden">
                <div className="text-[10px] text-secondary-text">SECURITY LEDGER</div>
                <div className="font-bold text-xs text-primary-text">Flask REST Active</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Network Status Footer */}
      <div className="pt-3 border-t border-structural-line flex items-center gap-2">
        <Wifi className="w-3.5 h-3.5 text-laser-emerald shrink-0" />
        {!isCollapsed && <span className="text-[10px] text-secondary-text">LINK: 100% ONLINE</span>}
      </div>
    </aside>
  );
}
