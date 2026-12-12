export interface Vector3Mm {
  x: number;
  y: number;
  z: number;
}

export interface AabbMm {
  min: Vector3Mm;
  max: Vector3Mm;
}

function assertFiniteVector(value: Vector3Mm, label: string): void {
  for (const axis of ["x", "y", "z"] as const) {
    if (!Number.isFinite(value[axis])) {
      throw new RangeError(label + "." + axis + " must be a finite number.");
    }
  }
}

/** Create an axis-aligned bounding box from its minimum corner and positive size. */
export function createAabbMm(origin: Vector3Mm, size: Vector3Mm): AabbMm {
  assertFiniteVector(origin, "origin");
  assertFiniteVector(size, "size");

  for (const axis of ["x", "y", "z"] as const) {
    if (size[axis] <= 0) {
      throw new RangeError("size." + axis + " must be greater than zero.");
    }
  }

  return {
    min: { ...origin },
    max: {
      x: origin.x + size.x,
      y: origin.y + size.y,
      z: origin.z + size.z,
    },
  };
}

/** Return the positive common volume of two boxes. Face/edge contact is zero. */
export function intersectionVolumeMm3(a: AabbMm, b: AabbMm): number {
  const overlapX = Math.max(0, Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x));
  const overlapY = Math.max(0, Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y));
  const overlapZ = Math.max(0, Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z));
  return overlapX * overlapY * overlapZ;
}

/**
 * Returns true only for volumetric overlap. Panels that merely touch at a face,
 * edge or point are not considered intersecting solids.
 */
export function overlapsInteriorMm(a: AabbMm, b: AabbMm, toleranceMm = 0): boolean {
  if (!Number.isFinite(toleranceMm) || toleranceMm < 0) {
    throw new RangeError("toleranceMm must be a finite non-negative number.");
  }

  const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  return overlapX > toleranceMm && overlapY > toleranceMm && overlapZ > toleranceMm;
}
