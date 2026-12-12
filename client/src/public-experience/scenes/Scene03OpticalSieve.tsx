import { TtiSieveDemonstrator } from "../demonstrators/TtiSieveDemonstrator";
import { Zap, Microscope } from "lucide-react";

export function Scene03OpticalSieve() {
  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-laser-emerald" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            03 / Screening
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-laser-emerald font-bold border-l border-structural-line pl-4">
            SPEC. ABSORBANCE: 450–650 nm
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-laser-emerald/40 bg-laser-emerald/10 font-mono text-xs text-laser-emerald font-medium">
          <Microscope className="w-3.5 h-3.5" />
          <span>Screening simulation</span>
        </div>

        <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-primary-text tracking-tight uppercase leading-tight">Before release.</h2>

        <p className="font-body text-base text-secondary-text leading-relaxed max-w-3xl">Try both screening outcomes to see how the results affect this unit’s status.</p>
      </div>

      {/* Interactive 5-Gate Laser Demonstrator */}
      <TtiSieveDemonstrator />
    </div>
  );
}
