import assert from 'node:assert';
import test from 'node:test';
import {
  initHistory,
  pushHistory,
  undoHistory,
  redoHistory,
  canUndo,
  canRedo,
} from '../lib/isometric/history';

test('History: Initial state and capabilities', () => {
  const history = initHistory<string[]>([], 10);

  assert.strictEqual(canUndo(history), false);
  assert.strictEqual(canRedo(history), false);
  assert.deepStrictEqual(history.present, []);
});

test('History: Push, Undo, and Redo flow', () => {
  let history = initHistory<string[]>(['state-0']);

  // Push state 1
  history = pushHistory(history, ['state-0', 'state-1']);
  assert.strictEqual(canUndo(history), true);
  assert.strictEqual(canRedo(history), false);
  assert.deepStrictEqual(history.present, ['state-0', 'state-1']);

  // Push state 2
  history = pushHistory(history, ['state-0', 'state-1', 'state-2']);
  assert.strictEqual(history.past.length, 2);

  // Undo to state 1
  history = undoHistory(history);
  assert.deepStrictEqual(history.present, ['state-0', 'state-1']);
  assert.strictEqual(canUndo(history), true);
  assert.strictEqual(canRedo(history), true);

  // Undo to state 0
  history = undoHistory(history);
  assert.deepStrictEqual(history.present, ['state-0']);
  assert.strictEqual(canUndo(history), false);
  assert.strictEqual(canRedo(history), true);

  // Redo back to state 1
  history = redoHistory(history);
  assert.deepStrictEqual(history.present, ['state-0', 'state-1']);

  // Redo back to state 2
  history = redoHistory(history);
  assert.deepStrictEqual(history.present, ['state-0', 'state-1', 'state-2']);
  assert.strictEqual(canRedo(history), false);
});

test('History: New action clears redo stack', () => {
  let history = initHistory<number[]>([1]);
  history = pushHistory(history, [1, 2]);
  history = pushHistory(history, [1, 2, 3]);

  // Undo twice
  history = undoHistory(history);
  history = undoHistory(history);
  assert.deepStrictEqual(history.present, [1]);
  assert.strictEqual(history.future.length, 2);

  // Perform a new action (branch)
  history = pushHistory(history, [1, 99]);
  assert.deepStrictEqual(history.present, [1, 99]);
  assert.strictEqual(canRedo(history), false);
  assert.strictEqual(history.future.length, 0);
});

test('History: Max depth cap enforcement', () => {
  let history = initHistory<number>(0, 3);

  history = pushHistory(history, 1);
  history = pushHistory(history, 2);
  history = pushHistory(history, 3);
  history = pushHistory(history, 4);

  // Depth is capped at 3 past states: [1, 2, 3] with present=4
  assert.strictEqual(history.past.length, 3);
  assert.deepStrictEqual(history.past, [1, 2, 3]);
  assert.strictEqual(history.present, 4);
});

test('History: Idempotent no-op for empty undo/redo', () => {
  const history = initHistory<string>('initial');

  // Undo at start
  const undone = undoHistory(history);
  assert.strictEqual(undone.present, 'initial');

  // Redo at start
  const redone = redoHistory(history);
  assert.strictEqual(redone.present, 'initial');
});
