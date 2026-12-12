import { describe, expect, it } from "vitest";
import {
  createAabbMm,
  intersectionVolumeMm3,
  overlapsInteriorMm,
} from "./aabb.js";

describe("AABB geometry in mm", () => {
  it("creates min/max corners from origin and size", () => {
    expect(createAabbMm(
      { x: 18, y: 0, z: 0 },
      { x: 564, y: 18, z: 557 },
    )).toEqual({
      min: { x: 18, y: 0, z: 0 },
      max: { x: 582, y: 18, z: 557 },
    });
  });

  it("does not treat face contact as volumetric overlap", () => {
    const left = createAabbMm({ x: 0, y: 0, z: 0 }, { x: 18, y: 720, z: 560 });
    const bottom = createAabbMm({ x: 18, y: 0, z: 0 }, { x: 564, y: 18, z: 557 });
    expect(overlapsInteriorMm(left, bottom)).toBe(false);
    expect(intersectionVolumeMm3(left, bottom)).toBe(0);
  });

  it("detects positive overlap volume", () => {
    const a = createAabbMm({ x: 0, y: 0, z: 0 }, { x: 20, y: 20, z: 20 });
    const b = createAabbMm({ x: 10, y: 10, z: 10 }, { x: 20, y: 20, z: 20 });
    expect(overlapsInteriorMm(a, b)).toBe(true);
    expect(intersectionVolumeMm3(a, b)).toBe(1000);
  });

  it("supports an overlap tolerance", () => {
    const a = createAabbMm({ x: 0, y: 0, z: 0 }, { x: 20, y: 20, z: 20 });
    const b = createAabbMm({ x: 19.5, y: 0, z: 0 }, { x: 20, y: 20, z: 20 });
    expect(overlapsInteriorMm(a, b, 1)).toBe(false);
    expect(overlapsInteriorMm(a, b, 0.1)).toBe(true);
  });

  it("rejects non-positive box sizes", () => {
    expect(() => createAabbMm(
      { x: 0, y: 0, z: 0 },
      { x: 10, y: 0, z: 10 },
    )).toThrow(RangeError);
  });
});
