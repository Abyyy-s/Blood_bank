import { useState } from "react";
import { Thermometer, ShieldAlert, CheckCircle2 } from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function ColdChainProbeDemonstrator() {
  const [temperature, setTemperature] = useState<number>(3.8); // Baseline nominal temp

  const isCompliant = temperature >= 1.0 && temperature <= 6.0;
  const isFreezing = temperature < 1.0;
  const isHyperthermic = temperature > 6.0;

  return (
    <div className="border border-structural-line rounded-lg bg-chamber p-5 space-y-4 select-none">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-structural-line gap-2 font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-cryo-cobalt" />
          <span className="uppercase tracking-wider font-semibold text-primary-text">
            Micro-Demonstrator: Active Cold-Chain Courier Probe
          </span>
        </div>
        <span className="text-[11px] text-secondary-text/70">
          WHO Standard Safe Range: 1.0°C – 6.0°C
        </span>
      </div>

      {/* Sensor Readout & Interactive Perturbation Slider */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Visual Temperature Dial Frame */}
        <div className="p-4 rounded border border-structural-line bg-quartz/50 flex flex-col justify-between space-y-3 font-mono">
          <div className="flex items-center justify-between text-xs text-secondary-text">
            <span>INSULATED COURIER TELEMETRY</span>
            <span className="tabular-nums">ELAPSED: 18m | ETA: 6m</span>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums flex items-baseline gap-1">
              <span
                className={cn(
                  isCompliant && "text-laser-emerald",
                  isHyperthermic && "text-arterial-crimson",
                  isFreezing && "text-cryo-cobalt"
                )}
              >
                {temperature.toFixed(1)}
              </span>
              <span className="text-sm text-secondary-text uppercase">°C</span>
            </div>

            {isCompliant && (
              <StatusPill status="available" label="COMPLIANT" size="sm" />
            )}
            {isHyperthermic && (
              <StatusPill status="discarded" label="THERMAL BREACH" size="sm" />
            )}
            {isFreezing && (
              <StatusPill status="cryo" label="FREEZING RISK" size="sm" />
            )}
          </div>

          <div className="text-[11px] font-body text-secondary-text">
            {isCompliant && (
              <span className="text-laser-emerald/90 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Cellular membrane integrity and gas exchange preserved.
              </span>
            )}
            {isHyperthermic && (
              <span className="text-arterial-crimson flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Bacterial proliferation hazard (&gt;6.0°C). Unit cannot be transfused.
              </span>
            )}
            {isFreezing && (
              <span className="text-cryo-cobalt flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Erythrocyte hemolysis hazard (&lt;1.0°C). Hemoglobin crystallization.
              </span>
            )}
          </div>
        </div>

        {/* Interactive Temperature Perturbation Slider */}
        <div className="space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between text-secondary-text">
            <span>PERTURB THERMAL PROBE:</span>
            <span className="font-bold text-primary-text tabular-nums">{temperature.toFixed(1)}°C</span>
          </div>

          <input
            type="range"
            min="-2.0"
            max="12.0"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            aria-label="Courier Transport Temperature Perturbation"
            className="w-full accent-arterial-crimson cursor-pointer"
          />

          <div className="flex justify-between text-[10px] text-secondary-text/70">
            <span>-2.0°C (Freezing)</span>
            <span className="text-laser-emerald font-bold">1.0°C – 6.0°C (Safe)</span>
            <span>+12.0°C (Hyperthermic)</span>
          </div>

          <div className="flex gap-2 pt-1">
            <Button size="sm" variant="outline" onClick={() => setTemperature(3.8)}>
              Nominal (3.8°C)
            </Button>
            <Button size="sm" variant="outline" onClick={() => setTemperature(8.5)}>
              Breach (+8.5°C)
            </Button>
            <Button size="sm" variant="outline" onClick={() => setTemperature(-0.5)}>
              Freeze (-0.5°C)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
