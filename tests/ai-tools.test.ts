import assert from 'node:assert';
import test from 'node:test';
import {
  AI_TOOL_DEFINITIONS,
  summarizeScene,
  describeSystemPrompt,
  PALETTE,
  AiAction,
} from '../lib/isometric/ai-tools';
import { createShapeFromParams } from '../components/IsometricCanvas';
import { Shape } from '../lib/isometric/types';

test('AI Tools: AI_TOOL_DEFINITIONS contains all expected tool schemas', () => {
  const functionTools = AI_TOOL_DEFINITIONS.filter(
    (t): t is { type: 'function'; function: { name: string; description?: string; parameters?: Record<string, any> } } =>
      t.type === 'function'
  );
  const toolNames = functionTools.map((t) => t.function.name);
  assert.ok(toolNames.includes('create_shape'));
  assert.ok(toolNames.includes('update_shape'));
  assert.ok(toolNames.includes('set_color'));
  assert.ok(toolNames.includes('set_opacity'));
  assert.ok(toolNames.includes('set_stroke'));
  assert.ok(toolNames.includes('set_shadow'));
  assert.ok(toolNames.includes('delete_shape'));
  assert.ok(toolNames.includes('select_shape'));
  assert.ok(toolNames.includes('duplicate_shape'));
  assert.ok(toolNames.includes('clear_canvas'));

  for (const tool of functionTools) {
    assert.strictEqual(tool.type, 'function');
    assert.ok(tool.function.name.length > 0);
    assert.ok(tool.function.description && tool.function.description.length > 0);
    assert.strictEqual(tool.function.parameters?.type, 'object');
  }
});

test('AI Tools: summarizeScene with empty scene', () => {
  const summary = summarizeScene([]);
  assert.strictEqual(summary, 'The canvas is currently empty (0 shapes).');
});

test('AI Tools: summarizeScene with shapes and selection', () => {
  const sampleShapes: Shape[] = [
    {
      id: 'shape-1',
      name: 'Platform',
      type: 'cuboid',
      position: { x: 0, y: 0, z: 0 },
      width: 200,
      depth: 200,
      height: 20,
      color: PALETTE.cream,
      opacity: 1,
    },
    {
      id: 'shape-2',
      name: 'Tower',
      type: 'cylinder',
      position: { x: 50, y: 50, z: 20 },
      radius: 35,
      height: 80,
      color: PALETTE.lilac,
      opacity: 0.9,
    },
  ];

  const summary = summarizeScene(sampleShapes, ['shape-2']);
  const parsed = JSON.parse(summary);

  assert.strictEqual(parsed.length, 2);
  assert.strictEqual(parsed[0].id, 'shape-1');
  assert.strictEqual(parsed[0].type, 'cuboid');
  assert.strictEqual(parsed[0].width, 200);
  assert.strictEqual(parsed[0].isSelected, undefined);

  assert.strictEqual(parsed[1].id, 'shape-2');
  assert.strictEqual(parsed[1].type, 'cylinder');
  assert.strictEqual(parsed[1].radius, 35);
  assert.strictEqual(parsed[1].opacity, 0.9);
  assert.strictEqual(parsed[1].isSelected, true);
});

test('AI Tools: describeSystemPrompt contains palette and coordinate guidelines', () => {
  const prompt = describeSystemPrompt();
  assert.ok(prompt.includes('Isometric 30° World Space'));
  assert.ok(prompt.includes('+Z axis'));
  assert.ok(prompt.includes(PALETTE.lilac));
  assert.ok(prompt.includes(PALETTE.lime));
  assert.ok(prompt.includes(PALETTE.mint));
});

test('AI Tools: createShapeFromParams produces valid polymorphic shapes', () => {
  // Cuboid
  const cuboid = createShapeFromParams(
    {
      type: 'cuboid',
      position: { x: 10, y: 20, z: 0 },
      width: 60,
      depth: 60,
      height: 60,
      color: PALETTE.lilac,
    },
    1
  );
  assert.strictEqual(cuboid.type, 'cuboid');
  assert.strictEqual(cuboid.position.x, 10);
  assert.strictEqual(cuboid.height, 60);

  // Cylinder
  const cylinder = createShapeFromParams(
    {
      type: 'cylinder',
      position: { x: 50, y: 50, z: 20 },
      radius: 40,
      height: 80,
      color: PALETTE.mint,
    },
    2
  );
  assert.strictEqual(cylinder.type, 'cylinder');
  if (cylinder.type === 'cylinder') {
    assert.strictEqual(cylinder.radius, 40);
  }

  // Prism
  const prism = createShapeFromParams(
    {
      type: 'prism',
      position: { x: -50, y: 0, z: 0 },
      width: 80,
      depth: 50,
      height: 50,
      orientation: 'y',
      color: PALETTE.coral,
    },
    3
  );
  assert.strictEqual(prism.type, 'prism');
  if (prism.type === 'prism') {
    assert.strictEqual(prism.orientation, 'y');
  }
});
