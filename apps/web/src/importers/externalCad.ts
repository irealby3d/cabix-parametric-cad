export interface ExternalCadPanel {
  id?: string | number;
  des?: string;
  name?: string;
  mat?: string;
  tex?: string;
  thick?: number;
  w?: number;
  h?: number;
  poly?: number[][];
  pos?: number[];
  quat?: number[];
  cuts?: unknown[];
  pockets?: Array<Record<string, unknown>>;
  bevels?: unknown[];
  butts?: Array<Record<string, unknown>>;
  holes?: unknown[];
  [key: string]: unknown;
}
export interface ExternalCadMesh {
  name?: string;
  material?: string;
  color?: string | null;
  verts?: number[][];
  tris?: number[][];
  [key: string]: unknown;
}
export interface ExternalCadDocument {
  info: Record<string, unknown>;
  panels: ExternalCadPanel[];
  furniture: unknown[];
  fittings: Array<Record<string, unknown>>;
  furn_meshes: ExternalCadMesh[];
  specification: Array<Record<string, unknown>>;
  dims: Array<Record<string, unknown>>;
  anims: Array<Record<string, unknown>>;
  [key: string]: unknown;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : [];
}
export function panelKey(panel: ExternalCadPanel, index: number): string {
  return String(panel.des ?? panel.id ?? `P${String(index + 1).padStart(2, "0")}`);
}
export function panelNumber(panel: ExternalCadPanel, key: "w" | "h" | "thick"): number {
  const value = panel[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
export async function loadExternalCadFile(file: File): Promise<ExternalCadDocument> {
  const maxCompressedBytes = 32 * 1024 * 1024;
  const maxExpandedBytes = 160 * 1024 * 1024;
  if (file.size > maxCompressedBytes) throw new Error("Fayl hajmi 32 MB limitdan katta.");
  const prefix = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const isGzip = (prefix[0] === 0x1f && prefix[1] === 0x8b) || file.name.toLowerCase().endsWith(".gz");
  let sourceText: string;
  if (isGzip) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Brauzer gzip ochishni qo‘llamaydi. Chrome yoki Edge brauzerining yangiroq versiyasidan foydalaning.");
    }
    const reader = file.stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        total += result.value.byteLength;
        if (total > maxExpandedBytes) {
          await reader.cancel();
          throw new Error("Ochilgan fayl 160 MB limitdan oshdi.");
        }
        chunks.push(result.value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    sourceText = new TextDecoder("utf-8").decode(bytes);
  } else {
    if (file.size > maxExpandedBytes) throw new Error("JSON fayl hajmi 160 MB limitdan katta.");
    sourceText = await file.text();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(sourceText);
  } catch {
    throw new Error("Fayl JSON formatida emas yoki buzilgan.");
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.panels) || parsed.panels.length === 0) {
    throw new Error("Mos CAD fayl topilmadi: 'panels' massivi mavjud emas.");
  }
  const validPanels = asArray<ExternalCadPanel>(parsed.panels).filter(panel =>
    isRecord(panel) &&
    Array.isArray(panel.poly) && panel.poly.length >= 3 &&
    Array.isArray(panel.pos) && panel.pos.length >= 3 &&
    Array.isArray(panel.quat) && panel.quat.length >= 4
  );
  if (validPanels.length === 0) {
    throw new Error("Faylda poligon konturi va 3D transformatsiyasi bor panel topilmadi.");
  }
  return {
    ...parsed,
    info: isRecord(parsed.info) ? parsed.info : {},
    panels: validPanels,
    furniture: asArray(parsed.furniture),
    fittings: asArray<Record<string, unknown>>(parsed.fittings),
    furn_meshes: asArray<ExternalCadMesh>(parsed.furn_meshes),
    specification: asArray<Record<string, unknown>>(parsed.specification),
    dims: asArray<Record<string, unknown>>(parsed.dims),
    anims: asArray<Record<string, unknown>>(parsed.anims),
  };
}
