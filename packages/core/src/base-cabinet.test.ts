import { describe, expect, it } from "vitest";
import { buildBaseCabinet } from "./base-cabinet.js";

const standardCabinet = {
  widthMm: 600, heightMm: 720, depthMm: 560,
  boardThicknessMm: 18, backThicknessMm: 3,
};

describe("buildBaseCabinet", () => {
  it("generates carcass panels for a 600 mm cabinet", () => {
    const result = buildBaseCabinet(standardCabinet);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.parts).toHaveLength(5);
    expect(result.parts.find((part) => part.id === "side-left")?.cutSizeMm)
      .toEqual({ width: 560, height: 720, thickness: 18 });
    expect(result.parts.find((part) => part.id === "bottom")?.cutSizeMm)
      .toEqual({ width: 564, height: 557, thickness: 18 });
    expect(result.parts.find((part) => part.id === "back")?.cutSizeMm)
      .toEqual({ width: 564, height: 684, thickness: 3 });
    expect(result.parts.find((part) => part.id === "side-right")?.positionMm.x).toBe(582);
  });

  it("provides axis-aligned solid sizes for the 3D viewport", () => {
    const result = buildBaseCabinet(standardCabinet);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.parts.find((part) => part.id === "side-left")?.sizeMm)
      .toEqual({ x: 18, y: 720, z: 560 });
    expect(result.parts.find((part) => part.id === "bottom")?.sizeMm)
      .toEqual({ x: 564, y: 18, z: 557 });
    expect(result.parts.find((part) => part.id === "back")?.sizeMm)
      .toEqual({ x: 564, y: 684, z: 3 });
  });

  it("places an internal shelf at the equal-clearance position", () => {
    const result = buildBaseCabinet({ ...standardCabinet, shelfCount: 1 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const shelf = result.parts.find((part) => part.id === "shelf-01");
    expect(shelf?.positionMm.y).toBe(351);
  });

  it("rejects out-of-range dimensions", () => {
    const result = buildBaseCabinet({ ...standardCabinet, widthMm: 100 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.diagnostics[0]?.path).toBe("widthMm");
  });

  it("rejects a shelf stack that cannot fit", () => {
    const result = buildBaseCabinet({
      widthMm: 600, heightMm: 200, depthMm: 560,
      boardThicknessMm: 30, backThicknessMm: 3, shelfCount: 5,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.diagnostics[0]?.code).toBe("SHELF_STACK_EXCEEDS_INTERIOR");
  });

  it("returns deterministic results for identical inputs", () => {
    expect(buildBaseCabinet({ ...standardCabinet, shelfCount: 2 }))
      .toEqual(buildBaseCabinet({ ...standardCabinet, shelfCount: 2 }));
  });

  it("applies documented defaults", () => {
    const result = buildBaseCabinet({
      widthMm: 600, heightMm: 720, depthMm: 560, boardThicknessMm: 18,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.backThicknessMm).toBe(3);
    expect(result.input.shelfCount).toBe(0);
  });
});
