import { describe, it, expect } from "vitest";
import {
  computeZeroOvershootEase,
  calculateGateSnapProgress,
  OPTICAL_GATE_DURATION_MS,
  createDefaultOpticalChannels,
} from "./gateSnap";

describe("Deterministic 120ms Optical Gate Snap Physics", () => {
  it("enforces locked 120ms optical gate duration", () => {
    expect(OPTICAL_GATE_DURATION_MS).toBe(120);
  });

  it("calculates strictly monotonic cubic ease-out with zero overshoot", () => {
    expect(computeZeroOvershootEase(0)).toBe(0);
    expect(computeZeroOvershootEase(0.5)).toBeCloseTo(0.875, 2);
    expect(computeZeroOvershootEase(1.0)).toBe(1.0);
    expect(computeZeroOvershootEase(1.5)).toBe(1.0); // Never overshoots 1.0
  });

  it("computes gate snap progress over time", () => {
    const start = 1000;
    expect(calculateGateSnapProgress(start, 1000)).toBe(0);
    expect(calculateGateSnapProgress(start, 1060)).toBeCloseTo(0.875, 2);
    expect(calculateGateSnapProgress(start, 1120)).toBe(1.0);
    expect(calculateGateSnapProgress(start, 1200)).toBe(1.0);
  });

  it("initializes all 5 pathogen channels with correct wavelengths", () => {
    const channels = createDefaultOpticalChannels();
    expect(channels.hiv?.wavelengthNm).toBe(450);
    expect(channels.hbv?.wavelengthNm).toBe(490);
    expect(channels.hcv?.wavelengthNm).toBe(532);
    expect(channels.syphilis?.wavelengthNm).toBe(590);
    expect(channels.malaria?.wavelengthNm).toBe(650);
  });
});
