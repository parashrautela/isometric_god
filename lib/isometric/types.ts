/**
 * Core type definitions for isometric projection, interactivity, shapes, layers, styling, and export.
 */

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export type FaceType = 'top' | 'left' | 'right';

export interface ProjectedFace {
  id: string;
  type: FaceType;
  points: Point2D[];
  pointsString: string; // Precomputed "x1,y1 x2,y2 ..." for SVG <polygon>
  fillColor: string;
  depthKey: number; // Depth score for sorting
}

export interface ProjectedShape {
  id: string;
  name: string;
  shapeType: 'cuboid' | 'cylinder' | 'prism';
  faces: ProjectedFace[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
  depthKey: number; // Depth score
  baseColor: string;
  shapeData?: Shape; // Link to source shape data for interactive shapes
  visible?: boolean;
}

export interface IsometricProjectionConfig {
  angleInDegrees?: number; // Default 30°
  scale?: number;          // Default 1
  origin?: Point2D;        // Canvas translation offset (cx, cy)
}

export interface ShadedColors {
  top: string;
  left: string;
  right: string;
}

export interface ShadingOptions {
  topLightnessMultiplier?: number;   // Default 1.0 (base color)
  leftLightnessMultiplier?: number;  // Default 0.85 (-15% lightness)
  rightLightnessMultiplier?: number; // Default 0.70 (-30% lightness)
}

// ---------------------------------------------------------------------------
// Interactive Shape Discriminated Union & Styling
// ---------------------------------------------------------------------------

export type ShapeType = 'cuboid' | 'cylinder' | 'prism';

export interface ShadowStyle {
  color: string;    // Hex flood color
  opacity: number;  // 0 to 1
  blur: number;     // Gaussian blur stdDeviation in px
  offsetX: number;
  offsetY: number;
}

export interface BaseShape {
  id: string;
  name: string;
  position: Point3D; // World origin { x, y, z }
  height: number;    // Vertical height along Z
  color: string;     // Base hex color
  opacity?: number;  // Shape opacity (0 to 1, default 1)
  visible?: boolean; // Layer visibility (default: true)
  locked?: boolean;  // Layer lock state (default: false)
  dropShadow?: ShadowStyle | null;  // Outer drop shadow (default: none)
  innerShadow?: ShadowStyle | null; // Inner shadow (default: none)
  strokeColor?: string; // Face outline color (default: a faint hairline)
  strokeWidth?: number; // Face outline width in px (default: 1)
}

export interface CuboidShape extends BaseShape {
  type: 'cuboid';
  width: number;     // Size along X
  depth: number;     // Size along Y
}

export interface CylinderShape extends BaseShape {
  type: 'cylinder';
  radius: number;    // Base radius
}

export interface PrismShape extends BaseShape {
  type: 'prism';
  width: number;     // Size along X
  depth: number;     // Size along Y
  orientation?: 'x' | 'y'; // Slope direction
}

export type Shape = CuboidShape | CylinderShape | PrismShape;

export type ToolMode = 'select' | 'place-cuboid' | 'place-cylinder' | 'place-prism';

export type HandleType = 'size-xy' | 'height-z' | 'radius-r';

export interface DragState {
  type: 'move-shape' | 'resize-handle' | 'pan-canvas' | 'marquee-select';
  startClientX: number;
  startClientY: number;
  shapeId?: string;
  handleType?: HandleType;
  initialShape?: Shape;
  initialShapesMap?: Record<string, Shape>; // For multi-shape group drag
  initialPan?: Point2D;
}

export interface MarqueeSelection {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export interface ViewportTransform {
  pan: Point2D;
  zoom: number;
}

export interface ExportOptions {
  padding?: number;         // Default 40px
  scale?: number;           // Default 1.5
  backgroundColor?: string; // Default transparent or '#ffffff'
  includeShadow?: boolean;  // Default false
}
