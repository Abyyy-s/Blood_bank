import { FifoMatcherDemonstrator } from "../demonstrators/FifoMatcherDemonstrator";
import { Siren, GitCommit } from "lucide-react";

export function Scene05TraumaFifo() {
  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Siren className="w-4 h-4 text-arterial-crimson animate-pulse" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            05 / Allocation
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-arterial-crimson font-bold border-l border-structural-line pl-4">
            LEVEL 1 TRAUMA INCOMING (O-REQ #401)
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-arterial-crimson/40 bg-arterial-crimson/10 font-mono text-xs text-arterial-crimson font-medium">
          <GitCommit className="w-3.5 h-3.5" />
          <span>Matching simulation</span>
        </div>

        <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-primary-text tracking-tight uppercase leading-tight">Which unit goes first?</h2>

        <p className="font-body text-base text-secondary-text leading-relaxed max-w-3xl">A hospital has requested O− red cells. Run the match to see which available unit expires first.</p>
      </div>

      {/* Interactive FIFO Demonstrator */}
      <FifoMatcherDemonstrator />
    </div>
  );
}
