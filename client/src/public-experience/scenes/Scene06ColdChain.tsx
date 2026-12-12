import { ColdChainProbeDemonstrator } from "../demonstrators/ColdChainProbeDemonstrator";
import { Truck, ThermometerSnowflake } from "lucide-react";

export function Scene06ColdChain() {
  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-cryo-cobalt" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            06 / Transport
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-cryo-cobalt font-bold border-l border-structural-line pl-4">
            GPS CORRIDOR: 48 km/h • ETA: 12 MIN
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cryo-cobalt/40 bg-cryo-cobalt/10 font-mono text-xs text-cryo-cobalt font-medium">
          <ThermometerSnowflake className="w-3.5 h-3.5" />
          <span>Transport simulation</span>
        </div>

        <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-primary-text tracking-tight uppercase leading-tight">On the way to hospital.</h2>

        <p className="font-body text-base text-secondary-text leading-relaxed max-w-3xl">Move the temperature slider to see how a change during transport triggers an alert.</p>
      </div>

      {/* Interactive Cold Chain Demonstrator */}
      <ColdChainProbeDemonstrator />
    </div>
  );
}
