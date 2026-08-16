import { Shape, Point2D } from './types';

export interface CanvasSavedState {
  version: number;
  shapes: Shape[];
  viewState?: {
    pan: Point2D;
    zoom: number;
  };
  updatedAt: number;
}

const STORAGE_KEY = 'isometric_canvas_scene_v1';
const DEBOUNCE_DELAY_MS = 500;

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingStateToSave: CanvasSavedState | null = null;

/**
 * Loads the persisted canvas state from localStorage.
 * Returns null if no state exists or if parsing fails.
 */
export function loadCanvasState(): CanvasSavedState | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as CanvasSavedState;
    if (parsed && Array.isArray(parsed.shapes)) {
      return parsed;
    }
  } catch (err) {
    console.warn('Failed to load canvas state from localStorage:', err);
  }

  return null;
}

/**
 * Synchronously writes the given state to localStorage immediately.
 */
export function saveCanvasStateImmediate(
  shapes: Shape[],
  viewState?: { pan: Point2D; zoom: number }
): void {
  if (typeof window === 'undefined') return;

  try {
    const state: CanvasSavedState = {
      version: 1,
      shapes,
      viewState,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    pendingStateToSave = null;
  } catch (err) {
    console.warn('Failed to save canvas state to localStorage:', err);
  }
}

/**
 * Debounced save to localStorage (waits 500ms after last change before writing to disk).
 */
export function saveCanvasStateDebounced(
  shapes: Shape[],
  viewState?: { pan: Point2D; zoom: number }
): void {
  if (typeof window === 'undefined') return;

  pendingStateToSave = {
    version: 1,
    shapes,
    viewState,
    updatedAt: Date.now(),
  };

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    if (pendingStateToSave) {
      saveCanvasStateImmediate(pendingStateToSave.shapes, pendingStateToSave.viewState);
    }
  }, DEBOUNCE_DELAY_MS);
}

/**
 * Flushes any pending debounced save immediately (e.g. before unload).
 */
export function flushPendingSave(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  if (pendingStateToSave) {
    saveCanvasStateImmediate(pendingStateToSave.shapes, pendingStateToSave.viewState);
  }
}

/**
 * Clears the saved canvas state from localStorage.
 */
export function clearCanvasState(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY);
    pendingStateToSave = null;
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  } catch (err) {
    console.warn('Failed to clear canvas state:', err);
  }
}
