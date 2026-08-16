/**
 * Pure, snapshot-based undo/redo history manager.
 */

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxDepth: number;
}

/**
 * Initializes a new history state with the given present value.
 */
export function initHistory<T>(initialState: T, maxDepth: number = 50): HistoryState<T> {
  return {
    past: [],
    present: initialState,
    future: [],
    maxDepth,
  };
}

/**
 * Checks if an undo action is available.
 */
export function canUndo<T>(history: HistoryState<T>): boolean {
  return history.past.length > 0;
}

/**
 * Checks if a redo action is available.
 */
export function canRedo<T>(history: HistoryState<T>): boolean {
  return history.future.length > 0;
}

/**
 * Pushes a new state snapshot onto the history stack.
 * Moves current `present` to `past`, sets `present = nextState`,
 * clears `future`, and enforces `maxDepth`.
 */
export function pushHistory<T>(history: HistoryState<T>, nextState: T): HistoryState<T> {
  // If next state is deeply equal or identical reference, do nothing
  if (history.present === nextState) {
    return history;
  }

  const newPast = [...history.past, history.present];

  // Enforce maximum stack depth
  if (newPast.length > history.maxDepth) {
    newPast.shift();
  }

  return {
    past: newPast,
    present: nextState,
    future: [], // Clear redo history upon new action
    maxDepth: history.maxDepth,
  };
}

/**
 * Steps backward in history: moves latest `past` to `present`,
 * and current `present` onto `future`.
 */
export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.past.length === 0) {
    return history; // No-op if at beginning
  }

  const previous = history.past[history.past.length - 1];
  const newPast = history.past.slice(0, history.past.length - 1);

  return {
    past: newPast,
    present: previous,
    future: [history.present, ...history.future],
    maxDepth: history.maxDepth,
  };
}

/**
 * Steps forward in history: moves latest `future` to `present`,
 * and current `present` onto `past`.
 */
export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.future.length === 0) {
    return history; // No-op if at latest
  }

  const next = history.future[0];
  const newFuture = history.future.slice(1);

  const newPast = [...history.past, history.present];
  if (newPast.length > history.maxDepth) {
    newPast.shift();
  }

  return {
    past: newPast,
    present: next,
    future: newFuture,
    maxDepth: history.maxDepth,
  };
}
