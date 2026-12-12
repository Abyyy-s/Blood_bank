import { useState } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { PROTAGONIST_UNIT } from "../state/narrativeState";
import { cn } from "@/lib/cn";

export function TtiSieveDemonstrator() {
  const [simulationState, setSimulationState] = useState<
    "idle" | "running" | "cleared" | "quarantined"
  >("idle");
  const [activeGateIndex, setActiveGateIndex] = useState<number>(-1);

  const gates = [
    { id: "hiv", name: "HIV 1/2 CLIA", nm: "450nm" },
    { id: "hbv", name: "HBsAg CHEM", nm: "490nm" },
    { id: "hcv", name: "HCV Ab ELISA", nm: "532nm" },
    { id: "syphilis", name: "Treponema TPHA", nm: "590nm" },
    { id: "malaria", name: "Plasmodium Ag", nm: "650nm" },
  ];

  const handleSimulateClearance = () => {
    setSimulationState("running");
    setActiveGateIndex(0);

    // Sequential deterministic gate sweep
    gates.forEach((_, idx) => {
      setTimeout(() => {
        setActiveGateIndex(idx);
        if (idx === gates.length - 1) {
          setTimeout(() => {
            setSimulationState("cleared");
            setActiveGateIndex(-1);
          }, 300);
        }
      }, idx * 250);
    });
  };

  const handleSimulateQuarantine = () => {
    setSimulationState("running");
    setActiveGateIndex(0);

    // Stops at HCV (index 2) with simulated failure
    [0, 1, 2].forEach((idx) => {
      setTimeout(() => {
        setActiveGateIndex(idx);
        if (idx === 2) {
          setTimeout(() => {
            setSimulationState("quarantined");
            setActiveGateIndex(2);
          }, 300);
        }
      }, idx * 250);
    });
  };

  const handleReset = () => {
    setSimulationState("idle");
    setActiveGateIndex(-1);
  };

  return (
    <div className="border border-structural-line rounded-lg bg-chamber p-5 space-y-4 select-none">
      {/* Header Calibration Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-structural-line gap-2 font-mono text-xs text-secondary-text">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-laser-emerald" />
          <span className="uppercase tracking-wider font-semibold text-primary-text">
            Micro-Demonstrator: 5-Gate Optical TTI Sieve
          </span>
        </div>
        <span className="text-[11px] text-secondary-text/70">
          Target Unit: {PROTAGONIST_UNIT.unitId}
        </span>
      </div>

      {/* 5-Gate Visual Channel Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        {gates.map((g, idx) => {
          const isScanning = activeGateIndex === idx && simulationState === "running";
          const isFailed = simulationState === "quarantined" && idx === 2;
          const isPassed =
            simulationState === "cleared" ||
            (simulationState === "quarantined" && idx < 2);

          return (
            <div
              key={g.id}
              className={cn(
                "p-3 rounded border font-mono transition-all duration-150 flex flex-col justify-between min-h-[85px]",
                isScanning && "border-laser-emerald bg-laser-emerald/10 shadow-sm",
                isFailed && "border-arterial-crimson bg-arterial-crimson/15",
                isPassed && "border-laser-emerald/40 bg-quartz/60",
                !isScanning && !isFailed && !isPassed && "border-structural-line bg-quartz/40 opacity-70"
              )}
            >
              <div>
                <div className="text-[10px] text-secondary-text">{g.nm}</div>
                <div className="text-xs font-semibold text-primary-text mt-0.5">{g.name}</div>
              </div>
              <div className="text-[10px] font-bold mt-2">
                {isScanning && <span className="text-laser-emerald animate-pulse">SCANNING...</span>}
                {isFailed && <span className="text-arterial-crimson">REACTIVE / HALT</span>}
                {isPassed && <span className="text-laser-emerald">NON-REACTIVE</span>}
                {!isScanning && !isFailed && !isPassed && (
                  <span className="text-secondary-text/50">STANDBY</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Telemetry Outcome Bar */}
      <div className="p-3 rounded bg-quartz/50 border border-structural-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-secondary-text">Outcome:</span>
          {simulationState === "cleared" && <StatusPill status="available" label="5-GATE PASS / RELEASED" />}
          {simulationState === "quarantined" && (
            <StatusPill status="quarantined" label="QUARANTINE LOCKOUT (HCV+)" />
          )}
          {simulationState === "running" && (
            <span className="text-primary-text animate-pulse">Executing Spectrophotometric Sweep...</span>
          )}
          {simulationState === "idle" && (
            <span className="text-secondary-text">Select a simulation scenario below</span>
          )}
        </div>

        {/* Live Accessibility Announcement */}
        <div className="sr-only" aria-live="polite">
          {simulationState === "cleared" && "All 5 optical pathogen tests cleared. Unit available."}
          {simulationState === "quarantined" && "HCV reactive finding detected. Unit quarantined."}
        </div>

        {/* Action Triggers */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            size="sm"
            variant="laser"
            disabled={simulationState === "running"}
            onClick={handleSimulateClearance}
          >
            Simulate 5-Gate Pass
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={simulationState === "running"}
            onClick={handleSimulateQuarantine}
          >
            Simulate Contaminant
          </Button>
          {simulationState !== "idle" && (
            <Button size="sm" variant="ghost" onClick={handleReset} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
