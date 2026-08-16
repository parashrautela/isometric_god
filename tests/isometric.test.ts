import assert from 'node:assert';
import test from 'node:test';
import { projectPoint3D, projectCuboid, projectCylinder, projectPrism } from '../lib/isometric/projection';
import { hexToRgb, rgbToHsl, hslToHex, getShadedColors } from '../lib/isometric/shading';

test('Shading Utility: Hex and HSL conversions', () => {
  // Hex to RGB
  const rgb = hexToRgb('#3B82F6');
  assert.strictEqual(rgb.r, 59);
  assert.strictEqual(rgb.g, 130);
  assert.strictEqual(rgb.b, 246);

  // RGB to HSL and back
  const hsl = rgbToHsl(59, 130, 246);
  assert.strictEqual(Math.round(hsl.h), 217);
  assert.ok(hsl.s > 80);

  const hexBack = hslToHex(hsl.h, hsl.s, hsl.l);
  assert.strictEqual(hexBack.toLowerCase(), '#3b82f6');
});

test('Shading Utility: Lightness hierarchy for 3 visible faces', () => {
  const baseColor = '#6366F1'; // Indigo
  const shaded = getShadedColors(baseColor);

  assert.ok(shaded.top.startsWith('#'));
  assert.ok(shaded.left.startsWith('#'));
  assert.ok(shaded.right.startsWith('#'));

  const rgbTop = hexToRgb(shaded.top);
  const rgbLeft = hexToRgb(shaded.left);
  const rgbRight = hexToRgb(shaded.right);

  const hslTop = rgbToHsl(rgbTop.r, rgbTop.g, rgbTop.b);
  const hslLeft = rgbToHsl(rgbLeft.r, rgbLeft.g, rgbLeft.b);
  const hslRight = rgbToHsl(rgbRight.r, rgbRight.g, rgbRight.b);

  // Lightness hierarchy: Top > Left > Right
  assert.ok(hslTop.l >= hslLeft.l, `Expected Top (${hslTop.l}) >= Left (${hslLeft.l})`);
  assert.ok(hslLeft.l > hslRight.l, `Expected Left (${hslLeft.l}) > Right (${hslRight.l})`);
});

test('Projection Engine: 30° Isometric Point Projection', () => {
  const origin = { x: 0, y: 0 };
  const scale = 1;

  // Origin point
  const p0 = projectPoint3D({ x: 0, y: 0, z: 0 }, { scale, origin });
  assert.strictEqual(p0.x, 0);
  assert.strictEqual(p0.y, 0);

  // +X axis: down-right at +30°
  const px = projectPoint3D({ x: 100, y: 0, z: 0 }, { scale, origin });
  assert.ok(Math.abs(px.x - 100 * Math.cos(Math.PI / 6)) < 0.001);
  assert.ok(Math.abs(px.y - 100 * Math.sin(Math.PI / 6)) < 0.001);
  assert.ok(px.x > 0);
  assert.ok(px.y > 0);

  // +Y axis: down-left at +150° (-30° to horizontal)
  const py = projectPoint3D({ x: 0, y: 100, z: 0 }, { scale, origin });
  assert.ok(Math.abs(py.x - (-100 * Math.cos(Math.PI / 6))) < 0.001);
  assert.ok(Math.abs(py.y - 100 * Math.sin(Math.PI / 6)) < 0.001);
  assert.ok(py.x < 0);
  assert.ok(py.y > 0);

  // +Z axis: straight UP (-screen Y)
  const pz = projectPoint3D({ x: 0, y: 0, z: 100 }, { scale, origin });
  assert.strictEqual(pz.x, 0);
  assert.strictEqual(pz.y, -100);
});

test('Projection Engine: Cuboid Generation', () => {
  const cuboid = projectCuboid({ x: 0, y: 0, z: 0 }, 50, 50, 80, '#3B82F6');

  assert.strictEqual(cuboid.shapeType, 'cuboid');
  assert.strictEqual(cuboid.faces.length, 3);

  const faceTypes = cuboid.faces.map((f) => f.type);
  assert.ok(faceTypes.includes('top'));
  assert.ok(faceTypes.includes('left'));
  assert.ok(faceTypes.includes('right'));

  // Every face must have 4 vertices
  for (const face of cuboid.faces) {
    assert.strictEqual(face.points.length, 4);
    assert.ok(face.pointsString.length > 0);
  }

  // Top face vertices should be higher (lower screen Y) than base
  const topFace = cuboid.faces.find((f) => f.type === 'top')!;
  const leftFace = cuboid.faces.find((f) => f.type === 'left')!;
  const minTopY = Math.min(...topFace.points.map((p) => p.y));
  const maxLeftY = Math.max(...leftFace.points.map((p) => p.y));
  assert.ok(minTopY < maxLeftY);
});

test('Projection Engine: Cylinder Generation', () => {
  const cylinder = projectCylinder({ x: 0, y: 0, z: 0 }, 40, 100, '#10B981', {}, 32);

  assert.strictEqual(cylinder.shapeType, 'cylinder');
  assert.strictEqual(cylinder.faces.length, 3);

  const topFace = cylinder.faces.find((f) => f.type === 'top')!;
  const leftFace = cylinder.faces.find((f) => f.type === 'left')!;
  const rightFace = cylinder.faces.find((f) => f.type === 'right')!;

  assert.strictEqual(topFace.points.length, 32);
  assert.ok(leftFace.points.length >= 8);
  assert.ok(rightFace.points.length >= 8);
});

test('Projection Engine: Prism Generation', () => {
  const prism = projectPrism({ x: 0, y: 0, z: 0 }, 60, 40, 50, '#EC4899', 'x');

  assert.strictEqual(prism.shapeType, 'prism');
  assert.strictEqual(prism.faces.length, 3);

  const leftFace = prism.faces.find((f) => f.type === 'left')!;
  assert.strictEqual(leftFace.points.length, 3); // Triangular face
});
