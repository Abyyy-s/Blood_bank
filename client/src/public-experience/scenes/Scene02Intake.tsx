import { Split, Sparkles, Thermometer } from "lucide-react";
import { UnitIdentifier } from "@/components/clinical/UnitIdentifier";
import { PROTAGONIST_UNIT } from "../state/narrativeState";

export function Scene02Intake() {
  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Split className="w-4 h-4 text-arterial-crimson" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            02 / Separation
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-primary-text font-bold border-l border-structural-line pl-4">
            CENTRIFUGE SPEED: 4,200 RPM (5,000 × g)
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <span className="font-mono text-xs text-secondary-text uppercase tracking-widest">
              Fractionation Machinery
            </span>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-primary-text tracking-tight uppercase leading-tight">One donation, three components.</h2>
          </div>

          <p className="font-body text-base text-secondary-text leading-relaxed">The donation is separated into red cells, platelets and plasma. Follow the red cells through the rest of the journey.</p>

          <div className="p-4 rounded-xl bg-chamber border border-structural-line space-y-3">
            <div className="text-xs font-mono text-secondary-text flex items-center justify-between">
              <span>ACTIVE BARCODE TRACE</span>
              <span className="text-laser-emerald font-bold">RFID ENCODED</span>
            </div>
            <UnitIdentifier
              unitId={PROTAGONIST_UNIT.unitId}
              bloodGroup={PROTAGONIST_UNIT.bloodGroup}
              componentType="Whole Blood → 3 Fractions"
            />
          </div>
        </div>

        {/* 3-Component Biological Separation Matrix */}
        <div className="lg:col-span-7 grid grid-cols-1 gap-3.5">
          {/* Fraction 1: Packed Red Blood Cells */}
          <div className="p-4 rounded-xl bg-chamber border border-structural-line hover:border-arterial-crimson/60 transition-colors space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-arterial-crimson" />
                <span className="font-display font-bold text-base text-primary-text">Packed Red Blood Cells (PRBC)</span>
              </div>
              <span className="font-mono text-xs font-bold text-arterial-crimson px-2 py-0.5 rounded bg-arterial-crimson/10 border border-arterial-crimson/30">
                280 mL • 42 Days
              </span>
            </div>
            <p className="font-body text-xs text-secondary-text">
              Concentrated hemoglobin for oxygenation in severe trauma & hemorrhage.
            </p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-secondary-text pt-1 border-t border-structural-line/60">
              <span className="flex items-center gap-1 text-primary-text"><Thermometer className="w-3.5 h-3.5 text-cryo-cobalt" /> Storage: 2–6°C</span>
              <span>Density: 1.095 g/mL</span>
            </div>
          </div>

          {/* Fraction 2: Platelet Concentrate */}
          <div className="p-4 rounded-xl bg-chamber border border-structural-line hover:border-serum-amber/60 transition-colors space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-serum-amber" />
                <span className="font-display font-bold text-base text-primary-text">Platelet Concentrate (Thrombocytes)</span>
              </div>
              <span className="font-mono text-xs font-bold text-serum-amber px-2 py-0.5 rounded bg-serum-amber/10 border border-serum-amber/30">
                55 mL • 5 Days
              </span>
            </div>
            <p className="font-body text-xs text-secondary-text">
              Critical clotting factor for oncology, surgical bleeding, and trauma coagulopathy.
            </p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-secondary-text pt-1 border-t border-structural-line/60">
              <span className="flex items-center gap-1 text-primary-text"><Sparkles className="w-3.5 h-3.5 text-serum-amber" /> 20–24°C (Constant Agitation)</span>
              <span>Short Viability</span>
            </div>
          </div>

          {/* Fraction 3: Fresh Frozen Plasma */}
          <div className="p-4 rounded-xl bg-chamber border border-structural-line hover:border-cryo-cobalt/60 transition-colors space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-cryo-cobalt" />
                <span className="font-display font-bold text-base text-primary-text">Fresh Frozen Plasma (FFP)</span>
              </div>
              <span className="font-mono text-xs font-bold text-cryo-cobalt px-2 py-0.5 rounded bg-cryo-cobalt/10 border border-cryo-cobalt/30">
                200 mL • 365 Days
              </span>
            </div>
            <p className="font-body text-xs text-secondary-text">
              Coagulation factor source rapidly blast-frozen within 8 hours to preserve protein activity.
            </p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-secondary-text pt-1 border-t border-structural-line/60">
              <span className="flex items-center gap-1 text-primary-text"><Thermometer className="w-3.5 h-3.5 text-cryo-cobalt" /> Storage: ≤ -18°C</span>
              <span>Long-Term Cryo Vault</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
