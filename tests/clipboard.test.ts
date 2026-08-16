import assert from 'node:assert';
import test from 'node:test';
import {
  duplicateShapes,
  copyShapes,
  pasteShapes,
  nudgeShapes,
  isMarqueeIntersectingAABB,
} from '../lib/isometric/clipboard';
import { Shape } from '../lib/isometric/types';

const SAMPLE_SHAPES: Shape[] = [
  {
    id: 'shape-1',
    name: 'Cuboid 1',
    type: 'cuboid',
    position: { x: 0, y: 0, z: 0 },
    width: 50,
    depth: 50,
    height: 50,
    color: '#c5b0f4',
  },
  {
    id: 'shape-2',
    name: 'Cylinder 2',
    type: 'cylinder',
    position: { x: 100, y: 100, z: 0 },
    radius: 30,
    height: 60,
    color: '#dceeb1',
  },
];

test('Clipboard: duplicateShapes offsets and selects new copies', () => {
  const { updatedShapes, newSelectedIds } = duplicateShapes(SAMPLE_SHAPES, ['shape-1'], { x: 20, y: 20, z: 0 });

  assert.strictEqual(updatedShapes.length, 3);
  assert.strictEqual(newSelectedIds.length, 1);

  const copy = updatedShapes.find((s) => s.id === newSelectedIds[0]);
  assert.ok(copy);
  assert.strictEqual(copy?.name, 'Cuboid 1 (Copy)');
  assert.strictEqual(copy?.position.x, 20);
  assert.strictEqual(copy?.position.y, 20);
});

test('Clipboard: copyShapes and pasteShapes flow', () => {
  const clipboard = copyShapes(SAMPLE_SHAPES, ['shape-1', 'shape-2']);
  assert.strictEqual(clipboard.length, 2);

  const { updatedShapes, newSelectedIds } = pasteShapes(SAMPLE_SHAPES, clipboard, { x: 15, y: 15, z: 0 });
  assert.strictEqual(updatedShapes.length, 4);
  assert.strictEqual(newSelectedIds.length, 2);

  const pasted1 = updatedShapes.find((s) => s.id === newSelectedIds[0]);
  assert.strictEqual(pasted1?.position.x, 15);
  assert.strictEqual(pasted1?.position.y, 15);
});

test('Clipboard: nudgeShapes offsets selected shapes precisely', () => {
  const nudged = nudgeShapes(SAMPLE_SHAPES, ['shape-1'], { dx: 5, dy: -5 });

  const shape1 = nudged.find((s) => s.id === 'shape-1');
  const shape2 = nudged.find((s) => s.id === 'shape-2');

  assert.strictEqual(shape1?.position.x, 5);
  assert.strictEqual(shape1?.position.y, -5);
  assert.strictEqual(shape2?.position.x, 100);
  assert.strictEqual(shape2?.position.y, 100);
});

test('Clipboard: isMarqueeIntersectingAABB intersection testing', () => {
  const bounds = { minX: 100, maxX: 200, minY: 100, maxY: 200 };

  // Overlapping marquee
  assert.ok(isMarqueeIntersectingAABB({ x1: 50, y1: 50, x2: 150, y2: 150 }, bounds));

  // Fully containing marquee
  assert.ok(isMarqueeIntersectingAABB({ x1: 50, y1: 50, x2: 250, y2: 250 }, bounds));

  // Non-overlapping marquee
  assert.ok(!isMarqueeIntersectingAABB({ x1: 0, y1: 0, x2: 50, y2: 50 }, bounds));
});
