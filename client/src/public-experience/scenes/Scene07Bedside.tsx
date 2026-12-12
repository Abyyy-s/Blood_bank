import { CheckCircle2, ShieldCheck, Heart, UserCheck, QrCode } from "lucide-react";
import { PROTAGONIST_UNIT } from "../state/narrativeState";

export function Scene07Bedside() {
  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4 sm:px-6 select-none space-y-10">
      {/* Top Telemetry Stamp */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-structural-line font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-arterial-crimson fill-arterial-crimson/40" />
          <span className="font-semibold text-primary-text uppercase tracking-wider">
            07 / Delivery
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="trace">UN-2026-08832</span>
          <span className="text-laser-emerald font-bold border-l border-structural-line pl-4">
            HANDSHAKE: 100% POSITIVE CROSS-MATCH
          </span>
        </div>
      </div>

      <div className="border border-structural-line rounded-xl bg-chamber p-6 md:p-8 space-y-8 shadow-2xl">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-laser-emerald/10 border border-laser-emerald/30 font-mono text-xs text-laser-emerald font-bold">
            <CheckCircle2 className="w-4 h-4" /> Verification complete
          </div>

          <h2 className="font-display font-black text-3xl sm:text-5xl text-primary-text tracking-tight uppercase leading-tight">At the bedside.</h2>

          <p className="font-body text-base text-secondary-text leading-relaxed max-w-3xl">The demonstration ends with a check of the unit barcode and the patient’s wristband.</p>
        </div>

        {/* Dual Barcode Cross-Match Verification Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-quartz/60 border border-structural-line space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between text-secondary-text">
              <span className="flex items-center gap-1.5"><QrCode className="w-3.5 h-3.5 text-primary-text" /> UNIT SCAN</span>
              <span className="text-laser-emerald font-bold">VERIFIED</span>
            </div>
            <div className="font-bold text-base text-primary-text">{PROTAGONIST_UNIT.unitId}</div>
            <div className="text-secondary-text text-[11px]">Type: PRBC • O-Negative Universal</div>
          </div>

          <div className="p-4 rounded-lg bg-quartz/60 border border-structural-line space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between text-secondary-text">
              <span className="flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5 text-primary-text" /> PATIENT WRISTBAND</span>
              <span className="text-laser-emerald font-bold">MATCHED</span>
            </div>
            <div className="font-bold text-base text-primary-text">PT-TRAUMA-9042</div>
            <div className="text-secondary-text text-[11px]">ICU Bed 04 • Attending: Dr. S. Vance</div>
          </div>
        </div>

        {/* Cryptographic Audit Hash Card */}
        <div className="p-5 rounded-lg bg-quartz border border-structural-line font-mono text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-secondary-text">
            <span className="flex items-center gap-2 text-primary-text font-bold">
              <ShieldCheck className="w-4 h-4 text-laser-emerald" />
              IMMUTABLE CHAIN AUDIT LOGGED
            </span>
            <span className="text-[11px]">2026-08-26T09:45:00Z</span>
          </div>

          <div className="text-primary-text font-semibold flex flex-col sm:flex-row sm:items-center justify-between pt-1 gap-1">
            <span className="text-secondary-text">CRYPTOGRAPHIC HASH:</span>
            <span className="text-laser-emerald tracking-widest break-all">{PROTAGONIST_UNIT.auditHash}</span>
          </div>

          <div className="text-[11px] text-secondary-text pt-2 border-t border-structural-line">
            Donor Intake (DNR-009182) → 5-Gate Optical Pass → Cryo Vault (3.8°C) → FIFO Dispatch → Bedside Infusion.
          </div>
        </div>
      </div>
    </div>
  );
}
