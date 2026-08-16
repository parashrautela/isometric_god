import { Shape, Point3D } from './types';

/**
 * Default offset applied to duplicated or pasted shapes in world coordinates.
 */
export const DEFAULT_DUPLICATE_OFFSET: Point3D = { x: 20, y: 20, z: 0 };

/**
 * Duplicates the specified shapes, offsetting their positions in world space.
 */
export function duplicateShapes(
  shapes: Shape[],
  selectedIds: string[],
  offset: Point3D = DEFAULT_DUPLICATE_OFFSET
): { updatedShapes: Shape[]; newSelectedIds: string[] } {
  if (selectedIds.length === 0) {
    return { updatedShapes: shapes, newSelectedIds: [] };
  }

  const selectedSet = new Set(selectedIds);
  const shapesToDuplicate = shapes.filter((s) => selectedSet.has(s.id));

  const newCopies: Shape[] = shapesToDuplicate.map((s, idx) => {
    const timestamp = Date.now() + idx;
    return {
      ...s,
      id: `${s.type}-${timestamp}`,
      name: `${s.name} (Copy)`,
      position: {
        x: s.position.x + offset.x,
        y: s.position.y + offset.y,
        z: s.position.z + offset.z,
      },
    };
  });

  const updatedShapes = [...shapes, ...newCopies];
  const newSelectedIds = newCopies.map((c) => c.id);

  return { updatedShapes, newSelectedIds };
}

/**
 * Copies the selected shapes to an in-memory clipboard array.
 */
export function copyShapes(shapes: Shape[], selectedIds: string[]): Shape[] {
  if (selectedIds.length === 0) return [];
  const selectedSet = new Set(selectedIds);
  return shapes
    .filter((s) => selectedSet.has(s.id))
    .map((s) => JSON.parse(JSON.stringify(s)));
}

/**
 * Pastes clipboard shapes into the canvas with an offset.
 */
export function pasteShapes(
  currentShapes: Shape[],
  clipboard: Shape[],
  offset: Point3D = DEFAULT_DUPLICATE_OFFSET
): { updatedShapes: Shape[]; newSelectedIds: string[] } {
  if (clipboard.length === 0) {
    return { updatedShapes: currentShapes, newSelectedIds: [] };
  }

  const newPasted: Shape[] = clipboard.map((s, idx) => {
    const timestamp = Date.now() + idx;
    return {
      ...s,
      id: `${s.type}-${timestamp}`,
      name: `${s.name} (Paste)`,
      position: {
        x: s.position.x + offset.x,
        y: s.position.y + offset.y,
        z: s.position.z + offset.z,
      },
    };
  });

  const updatedShapes = [...currentShapes, ...newPasted];
  const newSelectedIds = newPasted.map((p) => p.id);

  return { updatedShapes, newSelectedIds };
}

/**
 * Nudges all selected shapes by delta in world space.
 */
export function nudgeShapes(
  shapes: Shape[],
  selectedIds: string[],
  delta: { dx: number; dy: number; dz?: number }
): Shape[] {
  if (selectedIds.length === 0) return shapes;
  const selectedSet = new Set(selectedIds);
  const dz = delta.dz ?? 0;

  return shapes.map((shape) => {
    if (!selectedSet.has(shape.id)) return shape;
    return {
      ...shape,
      position: {
        x: shape.position.x + delta.dx,
        y: shape.position.y + delta.dy,
        z: shape.position.z + dz,
      },
    };
  });
}

/**
 * Checks if a 2D marquee selection rectangle intersects a 2D Axis-Aligned Bounding Box (AABB).
 */
export function isMarqueeIntersectingAABB(
  marquee: { x1: number; y1: number; x2: number; y2: number },
  bounds: { minX: number; maxX: number; minY: number; maxY: number }
): boolean {
  const mMinX = Math.min(marquee.x1, marquee.x2);
  const mMaxX = Math.max(marquee.x1, marquee.x2);
  const mMinY = Math.min(marquee.y1, marquee.y2);
  const mMaxY = Math.max(marquee.y1, marquee.y2);

  // AABB disjoint condition
  if (mMaxX < bounds.minX || mMinX > bounds.maxX || mMaxY < bounds.minY || mMinY > bounds.maxY) {
    return false;
  }

  return true;
}
