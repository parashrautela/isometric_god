import { Shape } from './types';

/**
 * Moves the selected shape one step forward in the stacking order (closer to front).
 * In array terms, moves toward the end of the array (higher index).
 */
export function bringForward(shapes: Shape[], selectedId: string): Shape[] {
  const index = shapes.findIndex((s) => s.id === selectedId);
  if (index === -1 || index >= shapes.length - 1) {
    return shapes; // Already at top or not found
  }

  const next = [...shapes];
  const temp = next[index];
  next[index] = next[index + 1];
  next[index + 1] = temp;
  return next;
}

/**
 * Moves the selected shape one step backward in the stacking order (closer to back).
 * In array terms, moves toward the start of the array (lower index).
 */
export function sendBackward(shapes: Shape[], selectedId: string): Shape[] {
  const index = shapes.findIndex((s) => s.id === selectedId);
  if (index <= 0) {
    return shapes; // Already at bottom or not found
  }

  const next = [...shapes];
  const temp = next[index];
  next[index] = next[index - 1];
  next[index - 1] = temp;
  return next;
}

/**
 * Moves the selected shape to the very front of the stacking order (drawn on top of all shapes).
 */
export function bringToFront(shapes: Shape[], selectedId: string): Shape[] {
  const index = shapes.findIndex((s) => s.id === selectedId);
  if (index === -1 || index === shapes.length - 1) {
    return shapes; // Already at top or not found
  }

  const shape = shapes[index];
  const filtered = shapes.filter((s) => s.id !== selectedId);
  return [...filtered, shape];
}

/**
 * Moves the selected shape to the very back of the stacking order (drawn behind all shapes).
 */
export function sendToBack(shapes: Shape[], selectedId: string): Shape[] {
  const index = shapes.findIndex((s) => s.id === selectedId);
  if (index <= 0) {
    return shapes; // Already at bottom or not found
  }

  const shape = shapes[index];
  const filtered = shapes.filter((s) => s.id !== selectedId);
  return [shape, ...filtered];
}

/**
 * Moves a shape from one layer index to another (used for drag-to-reorder in the Layers Panel).
 */
export function moveLayer(shapes: Shape[], fromIndex: number, toIndex: number): Shape[] {
  if (
    fromIndex < 0 ||
    fromIndex >= shapes.length ||
    toIndex < 0 ||
    toIndex >= shapes.length ||
    fromIndex === toIndex
  ) {
    return shapes;
  }

  const next = [...shapes];
  const [removed] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, removed);
  return next;
}

/**
 * Toggles visibility of a shape (hide / show without deleting).
 */
export function toggleShapeVisibility(shapes: Shape[], shapeId: string): Shape[] {
  return shapes.map((shape) =>
    shape.id === shapeId
      ? { ...shape, visible: shape.visible === false ? true : false }
      : shape
  );
}

/**
 * Toggles lock state of a shape (prevent accidental drag/selection).
 */
export function toggleShapeLock(shapes: Shape[], shapeId: string): Shape[] {
  return shapes.map((shape) =>
    shape.id === shapeId
      ? { ...shape, locked: !shape.locked }
      : shape
  );
}
