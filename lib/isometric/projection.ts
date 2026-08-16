import {
  Point2D,
  Point3D,
  ProjectedFace,
  ProjectedShape,
  IsometricProjectionConfig,
} from './types';
import { getShadedColors } from './shading';

/**
 * Standard 30° isometric constants
 */
export const DEFAULT_ANGLE_DEG = 30;
export const DEG_TO_RAD = Math.PI / 180;

/**
 * Helper to convert an array of Point2D points into an SVG polygon points string: "x1,y1 x2,y2 ..."
 */
export function pointsToSvgString(points: Point2D[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

/**
 * Computes bounding box for a set of 2D points.
 */
export function computeBounds(points: Point2D[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  if (points.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  let minX = points[0].x;
  let maxX = points[0].x;
  let minY = points[0].y;
  let maxY = points[0].y;

  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Projects a 3D world-space coordinate into 2D screen-space coordinates.
 *
 * Mathematical formula (standard 30° isometric projection):
 * screenX = origin.x + (x - y) * cos(angle) * scale
 * screenY = origin.y + (x + y) * sin(angle) * scale - z * scale
 *
 * @param point 3D point {x, y, z}
 * @param config Optional projection configuration (scale, origin, angle)
 * @returns 2D point {x, y}
 */
export function projectPoint3D(
  point: Point3D,
  config: IsometricProjectionConfig = {}
): Point2D {
  const angleDeg = config.angleInDegrees ?? DEFAULT_ANGLE_DEG;
  const angleRad = angleDeg * DEG_TO_RAD;
  const scale = config.scale ?? 1;
  const originX = config.origin?.x ?? 0;
  const originY = config.origin?.y ?? 0;

  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const screenX = originX + (point.x - point.y) * cosA * scale;
  const screenY = originY + (point.x + point.y) * sinA * scale - point.z * scale;

  return { x: screenX, y: screenY };
}

/**
 * Generates the projected 2D polygons and faces for a Cuboid.
 *
 * @param origin World-space position {x, y, z}
 * @param width Dimension along X-axis
 * @param depth Dimension along Y-axis
 * @param height Dimension along Z-axis (vertical)
 * @param baseColor Base hex color string (e.g. "#4F46E5")
 * @param config Optional projection configuration
 * @param id Optional identifier for the shape
 * @param name Optional display name
 */
export function projectCuboid(
  origin: Point3D,
  width: number,
  depth: number,
  height: number,
  baseColor: string,
  config: IsometricProjectionConfig = {},
  id: string = `cuboid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
  name: string = 'Cuboid'
): ProjectedShape {
  const { x, y, z } = origin;
  const shaded = getShadedColors(baseColor);

  // 3D vertices for the 3 visible faces
  // Top Face (at z + height):
  const top3D: Point3D[] = [
    { x: x, y: y, z: z + height },                 // Back
    { x: x + width, y: y, z: z + height },         // Right
    { x: x + width, y: y + depth, z: z + height }, // Front
    { x: x, y: y + depth, z: z + height },         // Left
  ];

  // Left Face (along Y at x..x+width, Y=y+depth):
  const left3D: Point3D[] = [
    { x: x, y: y + depth, z: z + height },         // Top Left
    { x: x + width, y: y + depth, z: z + height }, // Top Front
    { x: x + width, y: y + depth, z: z },          // Bottom Front
    { x: x, y: y + depth, z: z },                  // Bottom Left
  ];

  // Right Face (along X at y..y+depth, X=x+width):
  const right3D: Point3D[] = [
    { x: x + width, y: y + depth, z: z + height }, // Top Front
    { x: x + width, y: y, z: z + height },         // Top Right
    { x: x + width, y: y, z: z },                  // Bottom Right
    { x: x + width, y: y + depth, z: z },          // Bottom Front
  ];

  const topPoints = top3D.map((p) => projectPoint3D(p, config));
  const leftPoints = left3D.map((p) => projectPoint3D(p, config));
  const rightPoints = right3D.map((p) => projectPoint3D(p, config));

  const allPoints = [...topPoints, ...leftPoints, ...rightPoints];
  const bounds = computeBounds(allPoints);

  // Depth key for sorting (Painter's algorithm):
  // Using world center x + y + z
  const depthKey = (x + width / 2) + (y + depth / 2) + (z + height / 2);

  const faces: ProjectedFace[] = [
    {
      id: `${id}-face-left`,
      type: 'left',
      points: leftPoints,
      pointsString: pointsToSvgString(leftPoints),
      fillColor: shaded.left,
      depthKey: depthKey + 0.1,
    },
    {
      id: `${id}-face-right`,
      type: 'right',
      points: rightPoints,
      pointsString: pointsToSvgString(rightPoints),
      fillColor: shaded.right,
      depthKey: depthKey + 0.2,
    },
    {
      id: `${id}-face-top`,
      type: 'top',
      points: topPoints,
      pointsString: pointsToSvgString(topPoints),
      fillColor: shaded.top,
      depthKey: depthKey + 0.3,
    },
  ];

  return {
    id,
    name,
    shapeType: 'cuboid',
    faces,
    bounds,
    depthKey,
    baseColor,
  };
}

/**
 * Generates the projected 2D polygons and faces for an Isometric Cylinder.
 *
 * @param center Base center position {x, y, z}
 * @param radius Base radius
 * @param height Height along Z-axis
 * @param baseColor Base hex color string
 * @param config Optional projection configuration
 * @param segments Number of segments for circle discretization (default 32)
 * @param id Optional identifier
 * @param name Optional display name
 */
export function projectCylinder(
  center: Point3D,
  radius: number,
  height: number,
  baseColor: string,
  config: IsometricProjectionConfig = {},
  segments: number = 32,
  id: string = `cylinder-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
  name: string = 'Cylinder'
): ProjectedShape {
  const { x: cx, y: cy, z: cz } = center;
  const shaded = getShadedColors(baseColor);

  // In isometric projection, the screen extremes of a horizontal circle are at:
  // theta = 3pi/4 (leftmost silhouette), theta = pi/4 (front-center), theta = -pi/4 (rightmost silhouette)
  // We discretize the top ellipse and the visible front half of the cylinder body.

  const top3D: Point3D[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    top3D.push({
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      z: cz + height,
    });
  }
  const topPoints = top3D.map((p) => projectPoint3D(p, config));

  // For the curved side body:
  // Silhouette ranges from theta = 3*pi/4 (135°) through theta = pi/4 (45°) to theta = -pi/4 (-45° / 315°).
  // Left half of front body: theta from 135° down to 45°
  // Right half of front body: theta from 45° down to -45°
  const halfSegs = Math.max(8, Math.floor(segments / 4));

  // 1. Left Body Face (Medium Shade)
  const leftTopArc: Point2D[] = [];
  const leftBottomArc: Point2D[] = [];
  for (let i = 0; i <= halfSegs; i++) {
    const t = (3 * Math.PI) / 4 - (i / halfSegs) * (Math.PI / 2); // 135° -> 45°
    const px = cx + radius * Math.cos(t);
    const py = cy + radius * Math.sin(t);
    leftTopArc.push(projectPoint3D({ x: px, y: py, z: cz + height }, config));
    leftBottomArc.push(projectPoint3D({ x: px, y: py, z: cz }, config));
  }
  // Construct polygon: top arc left->center, bottom arc center->left
  const leftPoints: Point2D[] = [
    ...leftTopArc,
    ...leftBottomArc.reverse(),
  ];

  // 2. Right Body Face (Darkest Shade)
  const rightTopArc: Point2D[] = [];
  const rightBottomArc: Point2D[] = [];
  for (let i = 0; i <= halfSegs; i++) {
    const t = Math.PI / 4 - (i / halfSegs) * (Math.PI / 2); // 45° -> -45°
    const px = cx + radius * Math.cos(t);
    const py = cy + radius * Math.sin(t);
    rightTopArc.push(projectPoint3D({ x: px, y: py, z: cz + height }, config));
    rightBottomArc.push(projectPoint3D({ x: px, y: py, z: cz }, config));
  }
  // Construct polygon: top arc center->right, bottom arc right->center
  const rightPoints: Point2D[] = [
    ...rightTopArc,
    ...rightBottomArc.reverse(),
  ];

  const allPoints = [...topPoints, ...leftPoints, ...rightPoints];
  const bounds = computeBounds(allPoints);
  const depthKey = cx + cy + (cz + height / 2);

  const faces: ProjectedFace[] = [
    {
      id: `${id}-face-left`,
      type: 'left',
      points: leftPoints,
      pointsString: pointsToSvgString(leftPoints),
      fillColor: shaded.left,
      depthKey: depthKey + 0.1,
    },
    {
      id: `${id}-face-right`,
      type: 'right',
      points: rightPoints,
      pointsString: pointsToSvgString(rightPoints),
      fillColor: shaded.right,
      depthKey: depthKey + 0.2,
    },
    {
      id: `${id}-face-top`,
      type: 'top',
      points: topPoints,
      pointsString: pointsToSvgString(topPoints),
      fillColor: shaded.top,
      depthKey: depthKey + 0.3,
    },
  ];

  return {
    id,
    name,
    shapeType: 'cylinder',
    faces,
    bounds,
    depthKey,
    baseColor,
  };
}

/**
 * Generates the projected 2D polygons and faces for a Triangular Prism (Ramp/Wedge).
 * Default orientation slopes upwards along +X.
 *
 * @param origin Base position {x, y, z}
 * @param width Dimension along X
 * @param depth Dimension along Y
 * @param height Vertical peak height along Z
 * @param baseColor Base hex color string
 * @param orientation Ramp slope direction ('x' or 'y')
 * @param config Optional projection configuration
 * @param id Optional identifier
 * @param name Optional display name
 */
export function projectPrism(
  origin: Point3D,
  width: number,
  depth: number,
  height: number,
  baseColor: string,
  orientation: 'x' | 'y' = 'x',
  config: IsometricProjectionConfig = {},
  id: string = `prism-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
  name: string = 'Prism'
): ProjectedShape {
  const { x, y, z } = origin;
  const shaded = getShadedColors(baseColor);

  let top3D: Point3D[] = [];
  let left3D: Point3D[] = [];
  let right3D: Point3D[] = [];

  if (orientation === 'x') {
    // Ramp rises along +X (low at x, high at x + width)
    // Top Sloping Face:
    top3D = [
      { x: x, y: y, z: z },                                // Back-low
      { x: x + width, y: y, z: z + height },               // Back-high
      { x: x + width, y: y + depth, z: z + height },       // Front-high
      { x: x, y: y + depth, z: z },                        // Front-low
    ];

    // Left Face (front triangular slope at Y = y + depth):
    left3D = [
      { x: x, y: y + depth, z: z },                        // Front-low
      { x: x + width, y: y + depth, z: z + height },       // Front-high
      { x: x + width, y: y + depth, z: z },                // Front-base
    ];

    // Right Face (vertical back-to-front wall at X = x + width):
    right3D = [
      { x: x + width, y: y + depth, z: z + height },       // Top Front
      { x: x + width, y: y, z: z + height },               // Top Back
      { x: x + width, y: y, z: z },                        // Bottom Back
      { x: x + width, y: y + depth, z: z },                // Bottom Front
    ];
  } else {
    // Ramp rises along +Y (low at y, high at y + depth)
    top3D = [
      { x: x, y: y, z: z },
      { x: x + width, y: y, z: z },
      { x: x + width, y: y + depth, z: z + height },
      { x: x, y: y + depth, z: z + height },
    ];

    left3D = [
      { x: x, y: y, z: z },
      { x: x, y: y + depth, z: z + height },
      { x: x, y: y + depth, z: z },
    ];

    right3D = [
      { x: x + width, y: y + depth, z: z + height },
      { x: x, y: y + depth, z: z + height },
      { x: x, y: y + depth, z: z },
      { x: x + width, y: y + depth, z: z },
    ];
  }

  const topPoints = top3D.map((p) => projectPoint3D(p, config));
  const leftPoints = left3D.map((p) => projectPoint3D(p, config));
  const rightPoints = right3D.map((p) => projectPoint3D(p, config));

  const allPoints = [...topPoints, ...leftPoints, ...rightPoints];
  const bounds = computeBounds(allPoints);
  const depthKey = (x + width / 2) + (y + depth / 2) + (z + height / 2);

  const faces: ProjectedFace[] = [
    {
      id: `${id}-face-left`,
      type: 'left',
      points: leftPoints,
      pointsString: pointsToSvgString(leftPoints),
      fillColor: shaded.left,
      depthKey: depthKey + 0.1,
    },
    {
      id: `${id}-face-right`,
      type: 'right',
      points: rightPoints,
      pointsString: pointsToSvgString(rightPoints),
      fillColor: shaded.right,
      depthKey: depthKey + 0.2,
    },
    {
      id: `${id}-face-top`,
      type: 'top',
      points: topPoints,
      pointsString: pointsToSvgString(topPoints),
      fillColor: shaded.top,
      depthKey: depthKey + 0.3,
    },
  ];

  return {
    id,
    name,
    shapeType: 'prism',
    faces,
    bounds,
    depthKey,
    baseColor,
  };
}

/**
 * Sorts projected shapes back-to-front for painter's algorithm rendering.
 */
export function sortShapesBackToFront(shapes: ProjectedShape[]): ProjectedShape[] {
  return [...shapes].sort((a, b) => a.depthKey - b.depthKey);
}
