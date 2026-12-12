import { describe, it, expect } from "vitest";
import { resolveScene, SCENES, PROTAGONIST_UNIT } from "./narrativeState";

describe("Narrative State Model & Scene Resolution", () => {
  it("defines all 8 canonical scenes in correct sequence", () => {
    expect(SCENES.length).toBe(8);
    expect(SCENES[0]?.id).toBe("awakening");
    expect(SCENES[1]?.id).toBe("intake");
    expect(SCENES[2]?.id).toBe("sieve");
    expect(SCENES[3]?.id).toBe("vault");
    expect(SCENES[4]?.id).toBe("trauma_fifo");
    expect(SCENES[5]?.id).toBe("cold_chain");
    expect(SCENES[6]?.id).toBe("bedside");
    expect(SCENES[7]?.id).toBe("threshold");
  });

  it("resolves global progress to corresponding discrete scene", () => {
    // 0.0 -> Scene 01 (Awakening)
    const res0 = resolveScene(0.0);
    expect(res0.currentScene.id).toBe("awakening");
    expect(res0.currentScene.index).toBe(1);

    // 0.15 -> Scene 02 (Intake)
    const res1 = resolveScene(0.15);
    expect(res1.currentScene.id).toBe("intake");
    expect(res1.currentScene.index).toBe(2);

    // 0.30 -> Scene 03 (Sieve)
    const res2 = resolveScene(0.30);
    expect(res2.currentScene.id).toBe("sieve");
    expect(res2.currentScene.index).toBe(3);

    // 0.45 -> Scene 04 (Vault)
    const res3 = resolveScene(0.45);
    expect(res3.currentScene.id).toBe("vault");
    expect(res3.currentScene.index).toBe(4);

    // 0.60 -> Scene 05 (Trauma FIFO)
    const res4 = resolveScene(0.60);
    expect(res4.currentScene.id).toBe("trauma_fifo");
    expect(res4.currentScene.index).toBe(5);

    // 0.75 -> Scene 06 (Cold Chain)
    const res5 = resolveScene(0.75);
    expect(res5.currentScene.id).toBe("cold_chain");
    expect(res5.currentScene.index).toBe(6);

    // 0.90 -> Scene 07 (Bedside)
    const res6 = resolveScene(0.90);
    expect(res6.currentScene.id).toBe("bedside");
    expect(res6.currentScene.index).toBe(7);

    // 0.98 -> Scene 08 (Threshold)
    const res7 = resolveScene(0.98);
    expect(res7.currentScene.id).toBe("threshold");
    expect(res7.currentScene.index).toBe(8);
  });

  it("maintains protagonist unit invariants", () => {
    expect(PROTAGONIST_UNIT.unitId).toBe("UN-2026-08832");
    expect(PROTAGONIST_UNIT.bloodGroup).toBe("O-Rh-");
    expect(PROTAGONIST_UNIT.wholeBloodVolumeMl).toBe(450);
    expect(PROTAGONIST_UNIT.vaultRemainingDays).toBe(38);
    expect(PROTAGONIST_UNIT.cryoStorageTempC).toBe(3.8);
    expect(PROTAGONIST_UNIT.auditHash).toBe("0x9F8C2A1E4B7D03");
  });
});
