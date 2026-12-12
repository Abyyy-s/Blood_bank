import { cn } from "@/lib/cn";
import { GateState } from "../motion/gateSnap";

export interface OpticalLaserSieveSvgProps {
  channels?: Record<string, GateState>;
  onToggleGate?: (channelId: string) => void;
  activeLaser?: string;
  className?: string;
}

const DEFAULT_CHANNELS = [
  { id: "hiv", label: "HIV 1/2 CLIA", nm: "450nm", color: "#6366F1", u: 0.15 },
  { id: "hbv", label: "HBsAg CHEM", nm: "490nm", color: "#06B6D4", u: 0.32 },
  { id: "hcv", label: "HCV Ab ELISA", nm: "532nm", color: "#059669", u: 0.50 },
  { id: "syphilis", label: "Treponema TPHA", nm: "590nm", color: "#D48806", u: 0.68 },
  { id: "malaria", label: "Plasmodium Ag", nm: "650nm", color: "#C9182B", u: 0.85 },
];

export function OpticalLaserSieveSvg({
  channels,
  onToggleGate,
  activeLaser,
  className,
}: OpticalLaserSieveSvgProps) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden p-4 rounded border border-structural-line bg-chamber select-none",
        className
      )}
    >
      {/* Top Header / Spec Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-structural-line text-[11px] font-mono text-secondary-text">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-laser-emerald animate-pulse" />
          OPTICAL SIEVE: 5-PATHOGEN LASER GATES
        </span>
        <span className="text-primary-text font-semibold">120ms GATE SNAP</span>
      </div>

      {/* SVG Optical Laser Gates Overlay */}
      <svg
        viewBox="0 0 800 180"
        className="w-full h-auto mt-2"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="5-Pathogen Optical Laser Gates Sieve"
      >
        {/* Baseline Caliper Track */}
        <line
          x1="40"
          y1="90"
          x2="760"
          y2="90"
          stroke="#1E2E38"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* 5 Optical Laser Gates */}
        {DEFAULT_CHANNELS.map((ch, idx) => {
          const x = 80 + idx * 160;
          const isCleared = channels ? channels[ch.id]?.isOpen : true;
          const isTargeted = activeLaser === ch.id;

          return (
            <g
              key={ch.id}
              className="cursor-pointer transition-opacity duration-150"
              onClick={() => onToggleGate?.(ch.id)}
            >
              {/* Vertical Laser Beam (450-650nm) */}
              <line
                x1={x}
                y1="25"
                x2={x}
                y2="155"
                stroke={ch.color}
                strokeWidth={isTargeted ? "2.5" : "1.5"}
                strokeOpacity={isCleared ? "0.9" : "0.25"}
              />

              {/* Optical Slit Reticle Ticks */}
              <line x1={x - 8} y1="40" x2={x + 8} y2="40" stroke="#1E2E38" strokeWidth="1" />
              <line x1={x - 12} y1="90" x2={x + 12} y2="90" stroke="#1E2E38" strokeWidth="1" />
              <line x1={x - 8} y1="140" x2={x + 8} y2="140" stroke="#1E2E38" strokeWidth="1" />

              {/* Top Gate Sensor Node */}
              <circle
                cx={x}
                cy="25"
                r="4"
                fill={isCleared ? ch.color : "#111C22"}
                stroke={ch.color}
                strokeWidth="1.5"
              />

              {/* Bottom Gate Sensor Node */}
              <circle
                cx={x}
                cy="155"
                r="4"
                fill={isCleared ? ch.color : "#111C22"}
                stroke={ch.color}
                strokeWidth="1.5"
              />

              {/* Wavelength Callout */}
              <text
                x={x}
                y="18"
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="10"
                fontFamily="JetBrains Mono"
              >
                {ch.nm}
              </text>

              {/* Pathogen Label */}
              <text
                x={x}
                y="172"
                textAnchor="middle"
                fill={isCleared ? "#F1F5F9" : "#64748B"}
                fontSize="10"
                fontFamily="DM Sans"
                fontWeight="500"
              >
                {ch.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Semantic DOM Channel State Mirror */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 mt-2 border-t border-structural-line font-mono text-[11px]">
        {DEFAULT_CHANNELS.map((ch) => {
          const isCleared = channels ? channels[ch.id]?.isOpen : true;
          return (
            <div
              key={ch.id}
              className="p-1.5 rounded bg-quartz/50 border border-structural-line flex flex-col justify-between"
            >
              <div className="text-secondary-text truncate text-[10px]">{ch.label}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-secondary-text/70">{ch.nm}</span>
                <span
                  className={cn(
                    "font-bold text-[10px]",
                    isCleared ? "text-laser-emerald" : "text-serum-amber"
                  )}
                >
                  {isCleared ? "CLEAR" : "HOLD"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
