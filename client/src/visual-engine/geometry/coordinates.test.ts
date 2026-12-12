import { describe, it, expect } from "vitest";
import {
  getLayoutOrientation,
  computeConduitGeometry,
  mapNormalizedToPixel,
} from "./coordinates";

describe("Coordinate Transformations & Geometry", () => {
  it("determines orientation based on 768px breakpoint", () => {
    expect(getLayoutOrientation(1024)).toBe("horizontal");
    expect(getLayoutOrientation(768)).toBe("horizontal");
    expect(getLayoutOrientation(767)).toBe("vertical");
    expect(getLayoutOrientation(375)).toBe("vertical");
  });

  it("computes horizontal geometry on desktop", () => {
    const geom = computeConduitGeometry({ width: 1000, height: 400, dpr: 1 }, 20);
    expect(geom.orientation).toBe("horizontal");
    expect(geom.startX).toBe(20);
    expect(geom.endX).toBe(980);
    expect(geom.startY).toBe(200);
    expect(geom.length).toBe(960);
  });

  it("computes vertical arterial spine on mobile", () => {
    const geom = computeConduitGeometry({ width: 400, height: 800, dpr: 1 }, 20);
    expect(geom.orientation).toBe("vertical");
    expect(geom.startX).toBe(200);
    expect(geom.startY).toBe(20);
    expect(geom.endY).toBe(780);
    expect(geom.length).toBe(760);
  });

  it("maps normalized coordinates to pixel coordinates horizontally", () => {
    const geom = computeConduitGeometry({ width: 1000, height: 400, dpr: 1 }, 0);
    const centerPoint = mapNormalizedToPixel(0.5, 0, geom);
    expect(centerPoint.x).toBe(500);
    expect(centerPoint.y).toBe(200);

    const topOffset = mapNormalizedToPixel(0.5, -0.5, geom);
    expect(topOffset.x).toBe(500);
    expect(topOffset.y).toBeLessThan(200);
  });

  it("maps normalized coordinates to pixel coordinates vertically", () => {
    const geom = computeConduitGeometry({ width: 400, height: 800, dpr: 1 }, 0);
    const centerPoint = mapNormalizedToPixel(0.5, 0, geom);
    expect(centerPoint.x).toBe(200);
    expect(centerPoint.y).toBe(400);
  });
});
