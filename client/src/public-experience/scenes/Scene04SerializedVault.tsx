import { Thermometer, ShieldCheck, Layers, Radio } from "lucide-react";
import { PROTAGONIST_UNIT } from "../state/narrativeState";
import { cn } from "@/lib/cn";

export function Scene04SerializedVault() {
  const vaultMatrix = [
    { unitId: "UN-2026-08810", group: "A+", temp: 3.9, days: 34, slot: "SLOT A-01", isProtagonist: false },
    { unitId: "UN-2026-08825", group: "B+", temp: 3.7, days: 36, slot: "SLOT A-02", isProtagonist: false },
    { unitId: PROTAGONIST_UNIT.unitId, group: "O-", temp: 3.8, days: PROTAGONIST_UNIT.vaultRemainingDays, slot: "SLOT B-04", isProtagonist: true },
    { unitId: "UN-2026-08840", group: "AB-", temp: 4.1, days: 39, slot: "SLOT B-05", isProtagonist: false },
    { unitId: "UN-2026-08862", group: "O+", temp: 3.8, days: 40, slot: "SLOT C-01", isProtagonist: false },
    { unitId: "UN-2026-08890", group: "A-", temp: 3.6, days: 41, slot: "SLOT C-02", isProtagonist: false },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-cryo-cobalt" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            04 / Storage
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-cryo-cobalt font-bold border-l border-structural-line pl-4">
            VAULT CHAMBER: 3.8°C COMPLIANT (1.0°C – 6.0°C)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cryo-cobalt/40 bg-cryo-cobalt/10 font-mono text-xs text-cryo-cobalt font-medium">
              <Layers className="w-3.5 h-3.5" />
              <span>Storage simulation</span>
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-primary-text tracking-tight uppercase leading-tight">A place on the shelf.</h2>
          </div>

          <p className="font-body text-base text-secondary-text leading-relaxed">Find the highlighted O− unit in slot B-04. Each entry shows its temperature and the time left before expiry.</p>

          <div className="p-4 rounded-xl bg-chamber border border-structural-line space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between text-secondary-text">
              <span className="flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-laser-emerald" /> RFID SENSOR STATUS</span>
              <span className="text-laser-emerald font-bold">100% HEARTBEAT</span>
            </div>
            <div className="text-primary-text text-sm font-bold">Sector C-04 • Shelf Matrix 12</div>
          </div>
        </div>

        {/* Physical Rack Matrix Visualizer */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line font-mono text-xs text-secondary-text">
            <span>VAULT SECTOR C-04 RACK INVENTORY</span>
            <span className="text-primary-text font-bold">6 ACTIVE SLOTS</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
            {vaultMatrix.map((u) => (
              <div
                key={u.unitId}
                className={cn(
                  "p-3.5 rounded-lg border flex flex-col justify-between min-h-[95px] transition-all",
                  u.isProtagonist
                    ? "border-laser-emerald bg-laser-emerald/10 shadow-lg ring-1 ring-laser-emerald/40"
                    : "border-structural-line bg-quartz/40 opacity-80"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("font-bold text-xs", u.isProtagonist ? "text-primary-text" : "text-secondary-text")}>
                    {u.unitId}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-quartz text-[10px] font-bold text-arterial-crimson border border-structural-line">
                    {u.group}
                  </span>
                </div>

                <div className="text-[10px] text-secondary-text/80">{u.slot}</div>

                <div className="flex items-center justify-between pt-2 border-t border-structural-line/60 text-[11px]">
                  <span className="text-cryo-cobalt font-semibold">{u.temp}°C</span>
                  <span className={cn("font-bold", u.isProtagonist ? "text-laser-emerald" : "text-secondary-text")}>
                    {u.days}d Left
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-quartz/60 border border-structural-line flex items-center justify-between text-xs font-mono text-secondary-text">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-laser-emerald" />
              Thermal calibration certified. Delta: ±0.02°C.
            </span>
            <span className="text-primary-text font-bold">NOMINAL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
