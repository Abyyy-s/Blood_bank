/**
 * Pure mathematical functions for deterministic microfluidic physics & hemodynamics.
 * Zero-allocation in animation hot paths.
 */

/**
 * Clamps a number between min and max.
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Linear interpolation between start and end.
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * clamp(t, 0, 1);
}

/**
 * Maps a value from an input range to an output range with clamping.
 */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  if (inMax === inMin) return outMin;
  const normalized = clamp((value - inMin) / (inMax - inMin), 0, 1);
  return outMin + normalized * (outMax - outMin);
}

/**
 * Computes the physiological ambient arterial pulse wave.
 * Model: 60 bpm (1.0 Hz) baseline with physiological systolic expansion and dicrotic notch.
 * Returns a normalized multiplier around 1.0 (e.g. 0.95 to 1.05).
 */
export function calculateAmbientPulse(
  timeMs: number,
  bpm = 60,
  amplitude = 0.05
): number {
  const frequencyHz = bpm / 60; // 1.0 Hz for 60 bpm
  const tSec = timeMs / 1000;
  const phase = (tSec * frequencyHz) % 1;

  // Asymmetric physiological pulse wave: rapid systolic rise, gentle diastolic fall with dicrotic wave
  const primaryWave = Math.sin(phase * 2 * Math.PI);
  const harmonicDicrotic = 0.25 * Math.sin(phase * 4 * Math.PI + Math.PI / 4);
  const combined = primaryWave + harmonicDicrotic;

  return 1.0 + combined * amplitude;
}

/**
 * Calculates viscous deceleration on a moving fluid parcel.
 * Uses laminar drag coefficient.
 */
export function calculateViscousDrag(
  velocity: number,
  viscosityCoeff = 0.05,
  dt = 16.67
): number {
  const normalizedDt = dt / 16.67; // Normalized to 60 FPS frame time
  const decay = Math.exp(-viscosityCoeff * normalizedDt);
  return velocity * decay;
}

/**
 * Advances a parcel's longitudinal position within conduit bounds with laminar wrapping.
 */
export function advanceParcelPosition(
  currentPos: number,
  velocity: number,
  length: number,
  dt = 16.67
): number {
  if (length <= 0) return 0;
  const normalizedDt = dt / 16.67;
  const next = currentPos + velocity * normalizedDt;
  return ((next % length) + length) % length;
}
