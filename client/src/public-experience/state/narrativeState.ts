/**
 * Deterministic Narrative State Machine for the Life Link 0–90s Public Experience.
 * Resolves global scroll progress [0, 1] into discrete scenes and local progress.
 */

export type SceneId =
  | "awakening"
  | "intake"
  | "sieve"
  | "vault"
  | "trauma_fifo"
  | "cold_chain"
  | "bedside"
  | "threshold";

export interface SceneDefinition {
  id: SceneId;
  index: number;
  label: string;
  sublabel: string;
  timing: string;
  startU: number;
  endU: number;
}

export const SCENES: SceneDefinition[] = [
  {
    id: "awakening",
    index: 1,
    label: "The Awakening",
    sublabel: "Biological Origin & Perishability",
    timing: "0–5s",
    startU: 0.0,
    endU: 0.125,
  },
  {
    id: "intake",
    index: 2,
    label: "Intake & Fractionation",
    sublabel: "Serialization of UN-2026-08832",
    timing: "5–15s",
    startU: 0.125,
    endU: 0.25,
  },
  {
    id: "sieve",
    index: 3,
    label: "The 5-Gate Gauntlet",
    sublabel: "Microbiological Clearance",
    timing: "15–30s",
    startU: 0.25,
    endU: 0.4,
  },
  {
    id: "vault",
    index: 4,
    label: "The Serialized Cryo-Vault",
    sublabel: "Cryogenic Physical Matrix",
    timing: "30–45s",
    startU: 0.4,
    endU: 0.55,
  },
  {
    id: "trauma_fifo",
    index: 5,
    label: "Trauma Demand & FIFO Match",
    sublabel: "Deterministic Allocation",
    timing: "45–60s",
    startU: 0.55,
    endU: 0.7,
  },
  {
    id: "cold_chain",
    index: 6,
    label: "Cold-Chain Courier Transit",
    sublabel: "Thermal Compliance: 1.0–6.0°C",
    timing: "60–75s",
    startU: 0.7,
    endU: 0.85,
  },
  {
    id: "bedside",
    index: 7,
    label: "Bedside Delivery",
    sublabel: "Life Delivered & Audit Verification",
    timing: "75–90s",
    startU: 0.85,
    endU: 0.95,
  },
  {
    id: "threshold",
    index: 8,
    label: "Operational Threshold",
    sublabel: "Authenticated OS Gateway",
    timing: "90s+",
    startU: 0.95,
    endU: 1.0,
  },
];

export interface ResolvedScene {
  currentScene: SceneDefinition;
  localProgress: number; // [0, 1] within the current scene
  globalProgress: number;
}

/**
 * Resolves normalized global scroll progress [0, 1] into the active scene and local scene progress.
 */
export function resolveScene(globalProgress: number): ResolvedScene {
  const clampedU = Math.max(0, Math.min(1, globalProgress));

  // Find matching scene interval
  for (const scene of SCENES) {
    if (clampedU >= scene.startU && clampedU <= scene.endU) {
      const intervalLength = scene.endU - scene.startU;
      const localProgress =
        intervalLength > 0 ? (clampedU - scene.startU) / intervalLength : 0;
      return {
        currentScene: scene,
        localProgress: Math.max(0, Math.min(1, localProgress)),
        globalProgress: clampedU,
      };
    }
  }

  // Fallback to last scene
  const lastScene = SCENES[SCENES.length - 1]!;
  return {
    currentScene: lastScene,
    localProgress: 1.0,
    globalProgress: clampedU,
  };
}

/**
 * Protagonist Unit canonical metadata invariant.
 */
export const PROTAGONIST_UNIT = {
  unitId: "UN-2026-08832",
  bloodGroup: "O-Rh-",
  donorCode: "DNR-009182",
  wholeBloodVolumeMl: 450,
  fractionation: {
    prbcMl: 280,
    plateletsMl: 50,
    plasmaMl: 120,
  },
  baselineExpiryDays: 42,
  vaultRemainingDays: 38,
  targetRecipient: "Metropolitan Trauma ICU — Bedside 04",
  cryoStorageTempC: 3.8,
  auditHash: "0x9F8C2A1E4B7D03",
};
