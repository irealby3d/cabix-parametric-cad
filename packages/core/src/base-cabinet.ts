import {
  BaseCabinetInputSchema,
  type BaseCabinetInput,
  type NormalizedBaseCabinetInput,
} from "./schema.js";

export interface Point3Mm { x: number; y: number; z: number; }
export interface Size3Mm { x: number; y: number; z: number; }
export interface PanelDimensionsMm { width: number; height: number; thickness: number; }
export type CabinetPartKind = "side" | "horizontal" | "back" | "shelf";

export interface CabinetPart {
  id: string;
  kind: CabinetPartKind;
  label: string;
  quantity: 1;
  /** Manufacturing cut dimensions in the panel plane. */
  cutSizeMm: PanelDimensionsMm;
  /** Axis-aligned solid dimensions in the assembled model. */
  sizeMm: Size3Mm;
  /** Lower-front-left origin in the assembled cabinet. */
  positionMm: Point3Mm;
}

export interface Diagnostic {
  severity: "error";
  code: string;
  path: string;
  message: string;
}

export interface BaseCabinetResult {
  ok: true;
  engineVersion: "0.1.0";
  ruleSetVersion: "base-carcass-001";
  input: NormalizedBaseCabinetInput;
  envelopeMm: { width: number; height: number; depth: number };
  parts: CabinetPart[];
  totals: { partCount: number; panelAreaM2: number; panelVolumeM3: number };
  diagnostics: [];
}
export interface BaseCabinetFailure { ok: false; diagnostics: Diagnostic[]; }
export type BuildBaseCabinetResult = BaseCabinetResult | BaseCabinetFailure;

/**
 * Base carcass rule set:
 * - sides span full external height and depth;
 * - top and bottom fit between sides;
 * - back fits between sides and between top/bottom panels;
 * - back occupies the last backThicknessMm of cabinet depth;
 * - shelves fit between sides and stop at the back panel;
 * - fronts, feet, plinths, hardware, grooves and edge banding are excluded.
 *
 * Coordinates: X left-to-right, Y bottom-to-top, Z front-to-rear.
 * Origin: outside front-left-bottom corner. All dimensions are mm.
 */
export function buildBaseCabinet(input: BaseCabinetInput): BuildBaseCabinetResult {
  const parsed = BaseCabinetInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      diagnostics: parsed.error.issues.map((issue) => ({
        severity: "error" as const,
        code: issue.code.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
        path: issue.path.map(String).join("."),
        message: issue.message,
      })),
    };
  }

  const dimensions = parsed.data;
  const { widthMm, heightMm, depthMm, boardThicknessMm, backThicknessMm, shelfCount } = dimensions;
  const innerWidth = widthMm - 2 * boardThicknessMm;
  const innerHeight = heightMm - 2 * boardThicknessMm;
  const usableDepth = depthMm - backThicknessMm;
  const remainingShelfSpace = innerHeight - shelfCount * boardThicknessMm;

  if (remainingShelfSpace < 0) {
    return {
      ok: false,
      diagnostics: [{
        severity: "error",
        code: "SHELF_STACK_EXCEEDS_INTERIOR",
        path: "shelfCount",
        message: "The selected shelves are thicker than the available internal height.",
      }],
    };
  }

  const parts: CabinetPart[] = [
    {
      id: "side-left", kind: "side", label: "Left side", quantity: 1,
      cutSizeMm: { width: depthMm, height: heightMm, thickness: boardThicknessMm },
      sizeMm: { x: boardThicknessMm, y: heightMm, z: depthMm },
      positionMm: { x: 0, y: 0, z: 0 },
    },
    {
      id: "side-right", kind: "side", label: "Right side", quantity: 1,
      cutSizeMm: { width: depthMm, height: heightMm, thickness: boardThicknessMm },
      sizeMm: { x: boardThicknessMm, y: heightMm, z: depthMm },
      positionMm: { x: widthMm - boardThicknessMm, y: 0, z: 0 },
    },
    {
      id: "bottom", kind: "horizontal", label: "Bottom panel", quantity: 1,
      cutSizeMm: { width: innerWidth, height: usableDepth, thickness: boardThicknessMm },
      sizeMm: { x: innerWidth, y: boardThicknessMm, z: usableDepth },
      positionMm: { x: boardThicknessMm, y: 0, z: 0 },
    },
    {
      id: "top", kind: "horizontal", label: "Top panel", quantity: 1,
      cutSizeMm: { width: innerWidth, height: usableDepth, thickness: boardThicknessMm },
      sizeMm: { x: innerWidth, y: boardThicknessMm, z: usableDepth },
      positionMm: { x: boardThicknessMm, y: heightMm - boardThicknessMm, z: 0 },
    },
    {
      id: "back", kind: "back", label: "Back panel", quantity: 1,
      cutSizeMm: { width: innerWidth, height: innerHeight, thickness: backThicknessMm },
      sizeMm: { x: innerWidth, y: innerHeight, z: backThicknessMm },
      positionMm: { x: boardThicknessMm, y: boardThicknessMm, z: usableDepth },
    },
  ];

  if (shelfCount > 0) {
    const clearGap = remainingShelfSpace / (shelfCount + 1);
    for (let index = 0; index < shelfCount; index += 1) {
      const y = boardThicknessMm + clearGap * (index + 1) + boardThicknessMm * index;
      const number = String(index + 1).padStart(2, "0");
      parts.push({
        id: "shelf-" + number,
        kind: "shelf",
        label: "Shelf " + (index + 1),
        quantity: 1,
        cutSizeMm: { width: innerWidth, height: usableDepth, thickness: boardThicknessMm },
        sizeMm: { x: innerWidth, y: boardThicknessMm, z: usableDepth },
        positionMm: { x: boardThicknessMm, y, z: 0 },
      });
    }
  }

  const panelAreaMm2 = parts.reduce(
    (total, part) => total + part.cutSizeMm.width * part.cutSizeMm.height, 0,
  );
  const panelVolumeMm3 = parts.reduce(
    (total, part) => total + part.cutSizeMm.width * part.cutSizeMm.height * part.cutSizeMm.thickness, 0,
  );

  return {
    ok: true,
    engineVersion: "0.1.0",
    ruleSetVersion: "base-carcass-001",
    input: dimensions,
    envelopeMm: { width: widthMm, height: heightMm, depth: depthMm },
    parts,
    totals: {
      partCount: parts.length,
      panelAreaM2: panelAreaMm2 / 1_000_000,
      panelVolumeM3: panelVolumeMm3 / 1_000_000_000,
    },
    diagnostics: [],
  };
}
