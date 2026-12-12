import { describe, it, expect } from "vitest";
import {
  clamp,
  lerp,
  mapRange,
  calculateAmbientPulse,
  calculateViscousDrag,
  advanceParcelPosition,
} from "./fluidMath";

describe("Fluid Physics Mathematics", () => {
  it("clamps values correctly", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("linearly interpolates between endpoints", () => {
    expect(lerp(0, 100, 0.5)).toBe(50);
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
  });

  it("maps input ranges to output ranges", () => {
    expect(mapRange(5, 0, 10, 0, 100)).toBe(50);
    expect(mapRange(0, 0, 10, 50, 100)).toBe(50);
    expect(mapRange(10, 0, 10, 50, 100)).toBe(100);
  });

  it("computes 60 bpm ambient pulse oscillating around 1.0", () => {
    const pulseAt0 = calculateAmbientPulse(0, 60, 0.05);
    const pulseAt250 = calculateAmbientPulse(250, 60, 0.05);
    const pulseAt1000 = calculateAmbientPulse(1000, 60, 0.05);

    // Pulse should stay within [0.95, 1.05] bounds with amplitude 0.05
    expect(pulseAt0).toBeGreaterThanOrEqual(0.94);
    expect(pulseAt0).toBeLessThanOrEqual(1.06);
    expect(pulseAt250).toBeGreaterThanOrEqual(0.94);
    expect(pulseAt250).toBeLessThanOrEqual(1.06);

    // After exactly 1 full second (60 bpm = 1.0 Hz period), phase repeats
    expect(Math.abs(pulseAt1000 - pulseAt0)).toBeLessThan(0.01);
  });

  it("calculates viscous deceleration damping", () => {
    const initialVel = 10;
    const nextVel = calculateViscousDrag(initialVel, 0.05, 16.67);
    expect(nextVel).toBeLessThan(initialVel);
    expect(nextVel).toBeGreaterThan(0);
  });

  it("advances parcel position and wraps around conduit bounds", () => {
    const pos = advanceParcelPosition(0.8, 0.1, 1.0, 16.67);
    expect(pos).toBeCloseTo(0.9, 2);

    const wrapped = advanceParcelPosition(0.95, 0.1, 1.0, 16.67);
    expect(wrapped).toBeCloseTo(0.05, 2);
  });
});
