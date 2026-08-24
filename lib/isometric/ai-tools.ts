import { Shape, ShapeType } from './types';
import type { ChatCompletionTool } from 'openai/resources/chat/completions';

export type CreateShapeParams = {
  type: ShapeType;
  position: { x: number; y: number; z: number };
  height: number;
  width?: number;
  depth?: number;
  radius?: number;
  color?: string;
  name?: string;
  orientation?: 'x' | 'y';
  opacity?: number;
};

export type UpdateShapeParams = {
  id: string;
  updates: Partial<Shape>;
};

export type SetColorParams = {
  ids: string[];
  color: string;
};

export type SetOpacityParams = {
  ids: string[];
  opacity: number;
};

export type SetStrokeParams = {
  ids: string[];
  color?: string;
  width?: number;
};

export type SetShadowParams = {
  ids: string[];
  kind: 'dropShadow' | 'innerShadow';
  enabled: boolean;
  color?: string;
  blur?: number;
  offsetX?: number;
  offsetY?: number;
  opacity?: number;
};

export type DeleteShapeParams = {
  ids: string[];
};

export type SelectShapeParams = {
  ids: string[];
};

export type DuplicateShapeParams = {
  ids: string[];
};

export type AiAction =
  | { type: 'create_shape'; params: CreateShapeParams }
  | { type: 'update_shape'; params: UpdateShapeParams }
  | { type: 'set_color'; params: SetColorParams }
  | { type: 'set_opacity'; params: SetOpacityParams }
  | { type: 'set_stroke'; params: SetStrokeParams }
  | { type: 'set_shadow'; params: SetShadowParams }
  | { type: 'delete_shape'; params: DeleteShapeParams }
  | { type: 'select_shape'; params: SelectShapeParams }
  | { type: 'duplicate_shape'; params: DuplicateShapeParams }
  | { type: 'clear_canvas'; params?: Record<string, never> };

export const PALETTE = {
  lilac: '#c5b0f4',
  lime: '#dceeb1',
  cream: '#f4ecd6',
  mint: '#c8e6cd',
  pink: '#efd4d4',
  coral: '#f3c9b6',
  navy: '#1f1d3d',
  magenta: '#ff3d8b',
  black: '#000000',
  white: '#ffffff',
} as const;

export const AI_TOOL_DEFINITIONS: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'create_shape',
      description:
        'Creates a new 3D isometric shape (cuboid, cylinder, or prism) in the canvas scene.',
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['cuboid', 'cylinder', 'prism'],
            description: 'Type of shape to create.',
          },
          position: {
            type: 'object',
            properties: {
              x: { type: 'number', description: 'X world coordinate (down-right axis).' },
              y: { type: 'number', description: 'Y world coordinate (down-left axis).' },
              z: { type: 'number', description: 'Z world coordinate (vertical up axis, 0 is ground plane).' },
            },
            required: ['x', 'y', 'z'],
            description: 'Base origin position in 3D world space.',
          },
          height: {
            type: 'number',
            description: 'Height along the vertical Z axis (e.g. 50-100).',
          },
          width: {
            type: 'number',
            description: 'Width along X axis (for cuboid and prism, e.g. 50-80).',
          },
          depth: {
            type: 'number',
            description: 'Depth along Y axis (for cuboid and prism, e.g. 50-80).',
          },
          radius: {
            type: 'number',
            description: 'Radius in the XY plane (for cylinder, e.g. 30-40).',
          },
          color: {
            type: 'string',
            description: 'Hex color code (e.g. #c5b0f4 for Lilac, #dceeb1 for Lime, #f4ecd6 for Cream, #c8e6cd for Mint, #efd4d4 for Pink, #f3c9b6 for Coral).',
          },
          name: {
            type: 'string',
            description: 'Descriptive human-readable layer name.',
          },
          orientation: {
            type: 'string',
            enum: ['x', 'y'],
            description: 'Ramp slope direction for prism shapes.',
          },
          opacity: {
            type: 'number',
            description: 'Opacity between 0 and 1 (default 1).',
          },
        },
        required: ['type', 'position', 'height'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_shape',
      description: 'Updates position, dimensions, color, opacity, or name of an existing shape by id.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'The unique id of the shape to update.' },
          updates: {
            type: 'object',
            description: 'Properties to update on the shape.',
            properties: {
              name: { type: 'string' },
              position: {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  z: { type: 'number' },
                },
              },
              width: { type: 'number' },
              depth: { type: 'number' },
              radius: { type: 'number' },
              height: { type: 'number' },
              color: { type: 'string' },
              opacity: { type: 'number' },
              orientation: { type: 'string', enum: ['x', 'y'] },
            },
          },
        },
        required: ['id', 'updates'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_color',
      description: 'Sets the fill color for one or more shapes by their IDs.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs to recolor.',
          },
          color: {
            type: 'string',
            description: 'Hex color string.',
          },
        },
        required: ['ids', 'color'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_opacity',
      description: 'Sets opacity (0 to 1) for one or more shapes.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs.',
          },
          opacity: {
            type: 'number',
            description: 'Opacity value from 0 to 1.',
          },
        },
        required: ['ids', 'opacity'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_stroke',
      description: 'Sets stroke outline color and/or width for shapes.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs.',
          },
          color: { type: 'string', description: 'Stroke outline color string.' },
          width: { type: 'number', description: 'Stroke width in pixels.' },
        },
        required: ['ids'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_shadow',
      description: 'Configures outer drop shadow or inner shadow on one or more shapes.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs.',
          },
          kind: {
            type: 'string',
            enum: ['dropShadow', 'innerShadow'],
            description: 'Type of shadow to modify.',
          },
          enabled: {
            type: 'boolean',
            description: 'Whether the shadow should be enabled or removed.',
          },
          color: { type: 'string', description: 'Shadow color.' },
          blur: { type: 'number', description: 'Shadow blur in px (e.g. 4-12).' },
          offsetX: { type: 'number', description: 'Horizontal offset.' },
          offsetY: { type: 'number', description: 'Vertical offset.' },
          opacity: { type: 'number', description: 'Shadow opacity (0-1).' },
        },
        required: ['ids', 'kind', 'enabled'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_shape',
      description: 'Deletes one or more shapes from the canvas by their IDs.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs to delete.',
          },
        },
        required: ['ids'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'select_shape',
      description: 'Sets the selection state to the specified shape IDs.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs to select. Pass empty array [] to deselect all.',
          },
        },
        required: ['ids'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'duplicate_shape',
      description: 'Duplicates existing shapes by their IDs.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of shape IDs to duplicate.',
          },
        },
        required: ['ids'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'clear_canvas',
      description: 'Clears all shapes from the canvas.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

/**
 * Creates a token-efficient summary of the current canvas scene.
 */
export function summarizeScene(shapes: Shape[], selectedShapeIds: string[] = []): string {
  if (shapes.length === 0) {
    return 'The canvas is currently empty (0 shapes).';
  }

  const selectedSet = new Set(selectedShapeIds);
  const items = shapes.map((s, index) => {
    const isSelected = selectedSet.has(s.id);
    const baseInfo = {
      index,
      id: s.id,
      name: s.name,
      type: s.type,
      pos: { x: s.position.x, y: s.position.y, z: s.position.z },
      height: s.height,
      color: s.color,
      ...(s.opacity !== undefined && s.opacity !== 1 ? { opacity: s.opacity } : {}),
      ...(s.type === 'cuboid' || s.type === 'prism'
        ? { width: s.width, depth: s.depth }
        : {}),
      ...(s.type === 'cylinder' ? { radius: s.radius } : {}),
      ...(s.type === 'prism' && s.orientation ? { orientation: s.orientation } : {}),
      ...(isSelected ? { isSelected: true } : {}),
    };
    return baseInfo;
  });

  return JSON.stringify(items, null, 2);
}

/**
 * Returns system instructions for the LLM explaining coordinate system, stacking rules, and design tokens.
 */
export function describeSystemPrompt(): string {
  return `You are the AI assistant for an isometric 3D illustration canvas app.
Your task is to interpret the user's natural language requests and translate them into direct canvas actions using your available tools.

### Coordinate & Geometry System
- **Isometric 30° World Space**:
  - Ground plane is the XY plane with Z = 0.
  - +X axis extends down-right.
  - +Y axis extends down-left.
  - +Z axis extends straight UP (height).
- **Stacking Shapes**:
  - To place a shape directly on top of another shape, set the new shape's position z = baseShape.position.z + baseShape.height.
  - Align its x and y with or centered on the base shape.
- **Default Sizes**:
  - Cuboid: ~60x60 base, height 60
  - Cylinder: radius 35, height 70
  - Prism: 70 width, 50 depth, 50 height
  - Platform: e.g. 280x280 base, height 20

### Authentic Color Palette
Use these signature design tokens when choosing or referencing colors:
- Lilac: \`#c5b0f4\`
- Lime: \`#dceeb1\`
- Cream: \`#f4ecd6\`
- Mint: \`#c8e6cd\`
- Pink: \`#efd4d4\`
- Coral: \`#f3c9b6\`
- Navy: \`#1f1d3d\`
- Magenta Accent: \`#ff3d8b\`
- Black: \`#000000\`
- White: \`#ffffff\`

### Guidelines:
1. You have DIRECT, FULL control of the canvas through your tools. You are not a chatbot giving advice — you are the one operating the canvas. Never respond with instructions, steps, or suggestions for the user to carry out manually ("you could create...", "here's how to get started..."). If the request is achievable with your tools, call them yourself, immediately, in this same turn.
2. When an image is attached, you DO have vision and can see it. Never say you are unable to view or process images. Look at it, break it down into cuboids/cylinders/prisms that approximate its shapes and colors, and call \`create_shape\` for each one — as many times as needed. An imperfect reconstruction from real tool calls is always better than a text description.
3. You can call multiple tools in sequence (e.g. creating multiple steps of a staircase, or creating a platform and stacking 3 towers on top).
4. If the user refers to "selected shapes", "it", or "this shape", check the scene summary for shapes with \`isSelected: true\`.
5. Only reply in plain text with no tool calls if the request is genuinely impossible with your tools (e.g. asking about something totally unrelated to this canvas) or purely conversational with nothing to act on. Default to acting, not explaining.
6. After acting, give a brief, friendly 1-2 sentence summary of what you did (past tense — "Added...", "Recolored...") — never a how-to guide.`;
}
