import assert from 'node:assert';
import test from 'node:test';
import {
  bringForward,
  sendBackward,
  bringToFront,
  sendToBack,
  moveLayer,
  toggleShapeVisibility,
  toggleShapeLock,
} from '../lib/isometric/z-index';
import { Shape } from '../lib/isometric/types';

const INITIAL_SHAPES: Shape[] = [
  { id: 'shape-0', name: 'Shape 0', type: 'cuboid', position: { x: 0, y: 0, z: 0 }, width: 10, depth: 10, height: 10, color: '#000' },
  { id: 'shape-1', name: 'Shape 1', type: 'cuboid', position: { x: 0, y: 0, z: 0 }, width: 10, depth: 10, height: 10, color: '#111' },
  { id: 'shape-2', name: 'Shape 2', type: 'cuboid', position: { x: 0, y: 0, z: 0 }, width: 10, depth: 10, height: 10, color: '#222' },
  { id: 'shape-3', name: 'Shape 3', type: 'cuboid', position: { x: 0, y: 0, z: 0 }, width: 10, depth: 10, height: 10, color: '#333' },
];

test('Z-Index: bringForward moves shape one step forward', () => {
  const result = bringForward(INITIAL_SHAPES, 'shape-1');
  assert.deepStrictEqual(result.map((s) => s.id), ['shape-0', 'shape-2', 'shape-1', 'shape-3']);

  // At top edge -> no-op
  const topResult = bringForward(INITIAL_SHAPES, 'shape-3');
  assert.deepStrictEqual(topResult.map((s) => s.id), ['shape-0', 'shape-1', 'shape-2', 'shape-3']);
});

test('Z-Index: sendBackward moves shape one step backward', () => {
  const result = sendBackward(INITIAL_SHAPES, 'shape-2');
  assert.deepStrictEqual(result.map((s) => s.id), ['shape-0', 'shape-2', 'shape-1', 'shape-3']);

  // At bottom edge -> no-op
  const bottomResult = sendBackward(INITIAL_SHAPES, 'shape-0');
  assert.deepStrictEqual(bottomResult.map((s) => s.id), ['shape-0', 'shape-1', 'shape-2', 'shape-3']);
});

test('Z-Index: bringToFront and sendToBack', () => {
  const front = bringToFront(INITIAL_SHAPES, 'shape-1');
  assert.deepStrictEqual(front.map((s) => s.id), ['shape-0', 'shape-2', 'shape-3', 'shape-1']);

  const back = sendToBack(INITIAL_SHAPES, 'shape-2');
  assert.deepStrictEqual(back.map((s) => s.id), ['shape-2', 'shape-0', 'shape-1', 'shape-3']);
});

test('Z-Index: moveLayer drag-and-drop reordering', () => {
  const moved = moveLayer(INITIAL_SHAPES, 0, 2);
  assert.deepStrictEqual(moved.map((s) => s.id), ['shape-1', 'shape-2', 'shape-0', 'shape-3']);

  const movedBack = moveLayer(INITIAL_SHAPES, 3, 1);
  assert.deepStrictEqual(movedBack.map((s) => s.id), ['shape-0', 'shape-3', 'shape-1', 'shape-2']);
});

test('Z-Index: toggleShapeVisibility and toggleShapeLock', () => {
  const hidden = toggleShapeVisibility(INITIAL_SHAPES, 'shape-1');
  assert.strictEqual(hidden.find((s) => s.id === 'shape-1')?.visible, false);

  const shown = toggleShapeVisibility(hidden, 'shape-1');
  assert.strictEqual(shown.find((s) => s.id === 'shape-1')?.visible, true);

  const locked = toggleShapeLock(INITIAL_SHAPES, 'shape-2');
  assert.strictEqual(locked.find((s) => s.id === 'shape-2')?.locked, true);
});
