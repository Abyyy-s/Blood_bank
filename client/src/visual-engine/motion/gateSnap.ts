/**
 * Deterministic Optical Laser Gate Physics.
 * Governs the locked 120ms zero-overshoot gate snap transitions for 5-pathogen optical screening.
 */

export const OPTICAL_GATE_DURATION_MS = 120; // Exactly 120ms locked gate snap

export interface GateState {
  channelId: "hiv" | "hbv" | "hcv" | "syphilis" | "malaria";
  label: string;
  wavelengthNm: number;
  isOpen: boolean;
  progress: number; // [0, 1]
  lastTransitionTimeMs: number;
}

/**
 * Computes the zero-overshoot cubic ease-out curve.
 * Strictly monotonic: guaranteed to never exceed 1.0 or oscillate.
 */
export function computeZeroOvershootEase(t: number): number {
  const clampedT = Math.max(0, Math.min(1, t));
  // Cubic deceleration curve: 1 - (1 - t)^3
  const inverse = 1 - clampedT;
  return 1 - inverse * inverse * inverse;
}

/**
 * Computes the instantaneous gate transition progress given the transition start timestamp and current timestamp.
 */
export function calculateGateSnapProgress(
  startTimeMs: number,
  currentTimeMs: number,
  durationMs = OPTICAL_GATE_DURATION_MS
): number {
  if (durationMs <= 0) return 1.0;
  const elapsed = currentTimeMs - startTimeMs;
  const rawProgress = elapsed / durationMs;
  return computeZeroOvershootEase(rawProgress);
}

/**
 * Creates default initial state for all 5 optical pathogen laser channels.
 */
export function createDefaultOpticalChannels(): Record<
  string,
  GateState
> {
  return {
    hiv: {
      channelId: "hiv",
      label: "HIV 1/2 CLIA",
      wavelengthNm: 450,
      isOpen: false,
      progress: 0,
      lastTransitionTimeMs: 0,
    },
    hbv: {
      channelId: "hbv",
      label: "HBsAg CHEM",
      wavelengthNm: 490,
      isOpen: false,
      progress: 0,
      lastTransitionTimeMs: 0,
    },
    hcv: {
      channelId: "hcv",
      label: "HCV Ab ELISA",
      wavelengthNm: 532,
      isOpen: false,
      progress: 0,
      lastTransitionTimeMs: 0,
    },
    syphilis: {
      channelId: "syphilis",
      label: "Treponema TPHA",
      wavelengthNm: 590,
      isOpen: false,
      progress: 0,
      lastTransitionTimeMs: 0,
    },
    malaria: {
      channelId: "malaria",
      label: "Plasmodium Ag",
      wavelengthNm: 650,
      isOpen: false,
      progress: 0,
      lastTransitionTimeMs: 0,
    },
  };
}
