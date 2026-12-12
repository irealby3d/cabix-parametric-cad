export const CORE_PACKAGE = "@cabix/core" as const;
export const ENGINE_VERSION = "0.1.0" as const;
export const CANONICAL_LENGTH_UNIT = "mm" as const;

export {
  buildBaseCabinet,
  type BaseCabinetFailure,
  type BaseCabinetResult,
  type BuildBaseCabinetResult,
  type CabinetPart,
  type CabinetPartKind,
  type Diagnostic,
  type PanelDimensionsMm,
  type Point3Mm,
  type Size3Mm,
} from "./base-cabinet.js";

export {
  BaseCabinetInputSchema,
  type BaseCabinetInput,
  type NormalizedBaseCabinetInput,
} from "./schema.js";
