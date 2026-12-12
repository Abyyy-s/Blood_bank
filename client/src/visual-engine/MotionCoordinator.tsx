import { useState, useCallback } from "react";
import { FluidConduitCanvas } from "./canvas/FluidConduitCanvas";
import { OpticalLaserSieveSvg } from "./svg/OpticalLaserSieveSvg";
import { createDefaultOpticalChannels, GateState } from "./motion/gateSnap";
import { cn } from "@/lib/cn";

export interface MotionCoordinatorProps {
  initialProgress?: number;
  onProgressChange?: (progress: number) => void;
  className?: string;
}

export function MotionCoordinator({
  initialProgress = 0,
  onProgressChange,
  className,
}: MotionCoordinatorProps) {
  const [progress, setProgress] = useState(initialProgress);
  const [channels, setChannels] = useState<Record<string, GateState>>(
    createDefaultOpticalChannels()
  );
  const [activeLaser, setActiveLaser] = useState<string>("hcv");

  const handleProgressSlider = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextProgress = parseFloat(e.target.value);
      setProgress(nextProgress);
      onProgressChange?.(nextProgress);
    },
    [onProgressChange]
  );

  const toggleGate = useCallback((channelId: string) => {
    setActiveLaser(channelId);
    setChannels((prev) => {
      const current = prev[channelId];
      if (!current) return prev;
      return {
        ...prev,
        [channelId]: {
          ...current,
          isOpen: !current.isOpen,
          lastTransitionTimeMs: performance.now(),
        },
      };
    });
  }, []);

  return (
    <div
      className={cn(
        "space-y-6 w-full max-w-5xl mx-auto select-none",
        className
      )}
    >
      {/* 1. Canvas 2D Fluid Conduit Layer */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-secondary-text">
          <span className="uppercase tracking-wider">
            Layer 1: Canvas 2D Fluid Hemodynamics (60 FPS RAF Loop)
          </span>
          <span className="text-laser-emerald">AMBIENT 60 BPM (1.0 HZ) PULSE</span>
        </div>
        <FluidConduitCanvas progress={progress} velocity={1.5} />
      </div>

      {/* 2. SVG Optical Laser Sieve Layer */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-secondary-text">
          <span className="uppercase tracking-wider">
            Layer 2: SVG Optical Vector Gates (450–650nm Calibration)
          </span>
          <span className="text-primary-text font-semibold">120ms ZERO-OVERSHOOT SNAP</span>
        </div>
        <OpticalLaserSieveSvg
          channels={channels}
          onToggleGate={toggleGate}
          activeLaser={activeLaser}
        />
      </div>

      {/* 3. Progress Controller Bench (Phase 2 Diagnostic Calibration) */}
      <div className="p-4 rounded border border-structural-line bg-chamber flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="shrink-0 uppercase tracking-wider">Progress Index:</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={progress}
            onChange={handleProgressSlider}
            aria-label="Conduit Simulation Progress"
            className="w-full sm:w-48 accent-arterial-crimson cursor-pointer"
          />
          <span className="font-bold text-primary-text tabular-nums w-12 text-right">
            {(progress * 100).toFixed(0)}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span>PIPELINE: </span>
          <span className="px-2 py-0.5 rounded bg-laser-emerald/10 text-laser-emerald border border-laser-emerald/30 font-semibold">
            CANVAS 2D + SVG HYBRID SYNCHRONIZED
          </span>
        </div>
      </div>
    </div>
  );
}
