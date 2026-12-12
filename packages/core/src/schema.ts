import { z } from "zod";

const DimensionMm = z.number().finite();

export const BaseCabinetInputSchema = z.object({
  widthMm: DimensionMm.min(200).max(2400),
  heightMm: DimensionMm.min(200).max(2400),
  depthMm: DimensionMm.min(200).max(1200),
  boardThicknessMm: DimensionMm.min(12).max(30),
  backThicknessMm: DimensionMm.min(3).max(12).default(3),
  shelfCount: z.number().int().min(0).max(12).default(0),
}).strict();

export type BaseCabinetInput = z.input<typeof BaseCabinetInputSchema>;
export type NormalizedBaseCabinetInput = z.output<typeof BaseCabinetInputSchema>;
