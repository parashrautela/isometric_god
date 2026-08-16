import assert from 'node:assert';
import test from 'node:test';
import {
  projectAllShapes,
  calculateShapesBoundingBox,
  generateSvgString,
} from '../lib/isometric/export';
import { Shape } from '../lib/isometric/types';

const TEST_SHAPES: Shape[] = [
  {
    id: 'test-cuboid',
    name: 'Test Cuboid',
    type: 'cuboid',
    position: { x: 0, y: 0, z: 0 },
    width: 60,
    depth: 60,
    height: 80,
    color: '#3B82F6',
  },
  {
    id: 'test-cylinder',
    name: 'Test Cylinder',
    type: 'cylinder',
    position: { x: 100, y: 50, z: 0 },
    radius: 30,
    height: 70,
    color: '#10B981',
  },
  {
    id: 'test-prism',
    name: 'Test Prism',
    type: 'prism',
    position: { x: -80, y: -40, z: 0 },
    width: 50,
    depth: 40,
    height: 40,
    color: '#EC4899',
    orientation: 'x',
  },
];

test('Export: Polymorphic Shape Projection & Array Stacking Order', () => {
  const projected = projectAllShapes(TEST_SHAPES);

  assert.strictEqual(projected.length, 3);

  // Verify all 3 shape types were projected in array order
  assert.strictEqual(projected[0].shapeType, 'cuboid');
  assert.strictEqual(projected[1].shapeType, 'cylinder');
  assert.strictEqual(projected[2].shapeType, 'prism');

  // Verify optional depth-sorting flag
  const depthSorted = projectAllShapes(TEST_SHAPES, {}, true);
  for (let i = 0; i < depthSorted.length - 1; i++) {
    assert.ok(
      depthSorted[i].depthKey <= depthSorted[i + 1].depthKey,
      `Depth sort error at index ${i}`
    );
  }
});

test('Export: Tight Bounding Box Calculation', () => {
  const projected = projectAllShapes(TEST_SHAPES);
  const bbox = calculateShapesBoundingBox(projected, 30);

  assert.ok(bbox.width > 100);
  assert.ok(bbox.height > 100);
  assert.ok(Number.isFinite(bbox.minX));
  assert.ok(Number.isFinite(bbox.minY));
});

test('Export: Clean SVG String Generation without UI chrome', () => {
  const svgString = generateSvgString(TEST_SHAPES, {
    padding: 20,
    includeShadow: true,
  });

  // Verify XML & SVG tags
  assert.ok(svgString.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(svgString.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svgString.includes('viewBox='));
  assert.ok(svgString.includes('</svg>'));

  // Verify polygon faces for all shapes
  assert.ok(svgString.includes('data-name="Test Cuboid"'));
  assert.ok(svgString.includes('data-name="Test Cylinder"'));
  assert.ok(svgString.includes('data-name="Test Prism"'));

  // Ensure NO interactive UI chrome is present
  assert.ok(!svgString.includes('shape-handles'));
  assert.ok(!svgString.includes('isometric-grid'));
  assert.ok(!svgString.includes('selection-highlight'));
  assert.ok(!svgString.includes('ghost-shape'));
});
