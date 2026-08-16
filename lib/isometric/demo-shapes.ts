import { IsometricProjectionConfig, ProjectedShape } from './types';
import { projectCuboid, projectCylinder, projectPrism, sortShapesBackToFront } from './projection';

export interface DemoShapeConfig {
  type: 'cuboid' | 'cylinder' | 'prism';
  name: string;
  color: string;
  params: {
    origin?: { x: number; y: number; z: number };
    width?: number;
    depth?: number;
    height?: number;
    center?: { x: number; y: number; z: number };
    radius?: number;
    orientation?: 'x' | 'y';
  };
}

/**
 * Curated list of demo shapes placed in world space.
 * World space coordinate grid:
 * X: +Width (down-right)
 * Y: +Depth (down-left)
 * Z: +Height (upwards)
 */
export const DEMO_SHAPE_DEFINITIONS: DemoShapeConfig[] = [
  // 1. Large base platform
  {
    type: 'cuboid',
    name: 'Foundation Platform',
    color: '#3B82F6', // Vibrant Blue
    params: {
      origin: { x: -140, y: -140, z: 0 },
      width: 280,
      depth: 280,
      height: 24,
    },
  },
  // 2. Triangular Prism / Ramp on the left side of the platform
  {
    type: 'prism',
    name: 'Access Ramp (Prism)',
    color: '#EC4899', // Pink / Rose
    params: {
      origin: { x: -120, y: -30, z: 24 },
      width: 80,
      depth: 60,
      height: 50,
      orientation: 'x',
    },
  },
  // 3. Tall cuboid building / tower
  {
    type: 'cuboid',
    name: 'Main Tower',
    color: '#8B5CF6', // Purple
    params: {
      origin: { x: -30, y: -120, z: 24 },
      width: 70,
      depth: 70,
      height: 140,
    },
  },
  // 4. Isometric Cylinder standing on the platform
  {
    type: 'cylinder',
    name: 'Pillar Column (Cylinder)',
    color: '#10B981', // Emerald
    params: {
      center: { x: 50, y: -40, z: 24 },
      radius: 36,
      height: 90,
    },
  },
  // 5. Accent Step Cube in front
  {
    type: 'cuboid',
    name: 'Accent Cube',
    color: '#F59E0B', // Amber
    params: {
      origin: { x: -30, y: 40, z: 24 },
      width: 50,
      depth: 50,
      height: 50,
    },
  },
];

/**
 * Builds and projects the demo shapes with the given projection config.
 */
export function getProjectedDemoShapes(config: IsometricProjectionConfig = {}): ProjectedShape[] {
  const shapes: ProjectedShape[] = [];

  for (const [index, def] of DEMO_SHAPE_DEFINITIONS.entries()) {
    const id = `demo-shape-${index}`;
    if (def.type === 'cuboid' && def.params.origin && def.params.width && def.params.depth && def.params.height) {
      shapes.push(
        projectCuboid(
          def.params.origin,
          def.params.width,
          def.params.depth,
          def.params.height,
          def.color,
          config,
          id,
          def.name
        )
      );
    } else if (def.type === 'cylinder' && def.params.center && def.params.radius && def.params.height) {
      shapes.push(
        projectCylinder(
          def.params.center,
          def.params.radius,
          def.params.height,
          def.color,
          config,
          36,
          id,
          def.name
        )
      );
    } else if (def.type === 'prism' && def.params.origin && def.params.width && def.params.depth && def.params.height) {
      shapes.push(
        projectPrism(
          def.params.origin,
          def.params.width,
          def.params.depth,
          def.params.height,
          def.color,
          def.params.orientation ?? 'x',
          config,
          id,
          def.name
        )
      );
    }
  }

  return sortShapesBackToFront(shapes);
}
