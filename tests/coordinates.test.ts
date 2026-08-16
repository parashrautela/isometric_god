import assert from 'node:assert';
import test from 'node:test';
import { projectPoint3D } from '../lib/isometric/projection';
import {
  screenToWorldPoint,
  screenDeltaToWorldDelta,
  screenDeltaToHeightDelta,
} from '../lib/isometric/coordinates';
import { Point3D, IsometricProjectionConfig } from '../lib/isometric/types';

test('Coordinates: Round-trip Forward -> Inverse Projection', () => {
  const configs: IsometricProjectionConfig[] = [
    { scale: 1, origin: { x: 0, y: 0 } },
    { scale: 1.6, origin: { x: 600, y: 450 } },
    { scale: 2.5, origin: { x: 100, y: 200 } },
  ];

  const testPoints: Point3D[] = [
    { x: 0, y: 0, z: 0 },
    { x: 100, y: 50, z: 0 },
    { x: -140, y: 80, z: 0 },
    { x: 50, y: -90, z: 24 },
    { x: 250, y: 180, z: 100 },
  ];

  for (const config of configs) {
    for (const p of testPoints) {
      const screen = projectPoint3D(p, config);
      const reconstructed = screenToWorldPoint(screen, p.z, config);

      assert.ok(
        Math.abs(reconstructed.x - p.x) < 0.0001,
        `X mismatch: expected ${p.x}, got ${reconstructed.x} with config ${JSON.stringify(config)}`
      );
      assert.ok(
        Math.abs(reconstructed.y - p.y) < 0.0001,
        `Y mismatch: expected ${p.y}, got ${reconstructed.y} with config ${JSON.stringify(config)}`
      );
      assert.strictEqual(reconstructed.z, p.z);
    }
  }
});

test('Coordinates: Screen Delta to World Delta along axes', () => {
  const config: IsometricProjectionConfig = { scale: 1.5 };
  const cos30 = Math.cos(Math.PI / 6);
  const sin30 = Math.sin(Math.PI / 6);

  // Moving along the projected screen +X axis (dx_scr = cos30 * s, dy_scr = sin30 * s)
  const screenDeltaX = { x: cos30 * 1.5 * 10, y: sin30 * 1.5 * 10 };
  const worldDeltaX = screenDeltaToWorldDelta(screenDeltaX, config);

  assert.ok(Math.abs(worldDeltaX.dx - 10) < 0.0001);
  assert.ok(Math.abs(worldDeltaX.dy) < 0.0001);

  // Moving along the projected screen +Y axis (dx_scr = -cos30 * s, dy_scr = sin30 * s)
  const screenDeltaY = { x: -cos30 * 1.5 * 10, y: sin30 * 1.5 * 10 };
  const worldDeltaY = screenDeltaToWorldDelta(screenDeltaY, config);

  assert.ok(Math.abs(worldDeltaY.dx) < 0.0001);
  assert.ok(Math.abs(worldDeltaY.dy - 10) < 0.0001);
});

test('Coordinates: Screen Delta to Height Delta', () => {
  const config: IsometricProjectionConfig = { scale: 2.0 };

  // Upward drag of 40 screen pixels should increase height by 20 world units
  const screenDelta = { x: 0, y: -40 };
  const heightDelta = screenDeltaToHeightDelta(screenDelta, config);

  assert.strictEqual(heightDelta, 20);
});
