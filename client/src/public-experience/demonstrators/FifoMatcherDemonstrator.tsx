import { useState } from "react";
import { Cpu, CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { PROTAGONIST_UNIT } from "../state/narrativeState";
import { cn } from "@/lib/cn";

export function FifoMatcherDemonstrator() {
  const [allocationStep, setAllocationStep] = useState<
    "idle" | "evaluating" | "locked"
  >("idle");

  const candidates = [
    {
      unitId: "UN-2026-09144",
      group: "O-Rh-",
      remainingDays: 41,
      isProtagonist: false,
      reason: "Skipped (Newer batch)",
    },
    {
      unitId: "UN-2026-08990",
      group: "O-Rh-",
      remainingDays: 40,
      isProtagonist: false,
      reason: "Skipped (Newer batch)",
    },
    {
      unitId: PROTAGONIST_UNIT.unitId,
      group: "O-Rh-",
      remainingDays: PROTAGONIST_UNIT.vaultRemainingDays,
      isProtagonist: true,
      reason: "Oldest Viable Shelf Life (FIFO Priority)",
    },
  ];

  const handleRunFifo = () => {
    setAllocationStep("evaluating");
    setTimeout(() => {
      setAllocationStep("locked");
    }, 800);
  };

  const handleReset = () => {
    setAllocationStep("idle");
  };

  return (
    <div className="border border-structural-line rounded-lg bg-chamber p-5 space-y-4 select-none">
      {/* Header Requisition Demand Callout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-structural-line gap-2 font-mono text-xs">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cryo-cobalt" />
          <span className="uppercase tracking-wider font-semibold text-primary-text">
            Deterministic FIFO Allocation Engine
          </span>
        </div>
        <div className="px-2 py-0.5 rounded bg-arterial-crimson/15 text-arterial-crimson border border-arterial-crimson/30 text-[11px] font-bold">
          URGENT: METROPOLITAN TRAUMA ICU (O- PRBC)
        </div>
      </div>

      {/* Candidate Unit Inventory Row */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-mono text-secondary-text uppercase tracking-wider">
          Vault Candidates for O-Rh- Whole Blood Component:
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {candidates.map((c) => {
            const isSelected = allocationStep === "locked" && c.isProtagonist;
            const isSkipped = allocationStep === "locked" && !c.isProtagonist;

            return (
              <div
                key={c.unitId}
                className={cn(
                  "p-3 rounded border font-mono transition-all duration-200 flex flex-col justify-between min-h-[110px]",
                  isSelected && "border-laser-emerald bg-laser-emerald/10 shadow-md",
                  isSkipped && "border-structural-line bg-quartz/30 opacity-60",
                  allocationStep !== "locked" && "border-structural-line bg-quartz/50"
                )}
              >
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <span className="font-bold text-xs text-primary-text">{c.unitId}</span>
                    {c.isProtagonist && (
                      <span className="ml-1.5 px-1 py-0.2 rounded bg-laser-emerald/20 text-laser-emerald text-[9px] font-bold">
                        PROTAGONIST
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-secondary-text">{c.group}</span>
                </div>

                <div className="my-2 flex items-baseline justify-between text-xs">
                  <span className="text-secondary-text text-[10px]">Shelf Life:</span>
                  <span className={cn("font-bold tabular-nums", isSelected ? "text-laser-emerald" : "text-primary-text")}>
                    {c.remainingDays} Days
                  </span>
                </div>

                <div className="text-[10px] pt-1.5 border-t border-structural-line/60">
                  {allocationStep === "locked" ? (
                    isSelected ? (
                      <span className="text-laser-emerald font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> FIFO LOCKED
                      </span>
                    ) : (
                      <span className="text-secondary-text/70">{c.reason}</span>
                    )
                  ) : (
                    <span className="text-secondary-text/50">Awaiting Evaluation</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-3 rounded bg-quartz/50 border border-structural-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-secondary-text">Algorithm:</span>
          {allocationStep === "locked" ? (
            <StatusPill status="reserved" label="UNIT UN-2026-08832 FIFO ALLOCATED" />
          ) : (
            <span className="text-primary-text">
              {allocationStep === "evaluating" ? "Evaluating Expiry Timestamps..." : "Oldest-Viable-First (Zero Waste)"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            disabled={allocationStep === "evaluating" || allocationStep === "locked"}
            onClick={handleRunFifo}
            leftIcon={<Lock className="w-3.5 h-3.5" />}
          >
            {allocationStep === "evaluating" ? "Allocating..." : "Authorize FIFO Match"}
          </Button>
          {allocationStep === "locked" && (
            <Button size="sm" variant="ghost" onClick={handleReset}>
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
