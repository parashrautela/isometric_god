import {
  Point2D,
  Point3D,
  IsometricProjectionConfig,
} from './types';
import { DEFAULT_ANGLE_DEG, DEG_TO_RAD } from './projection';

/**
 * Converts a 2D screen coordinate back into a 3D world coordinate on a given Z height plane.
 *
 * Forward equation:
 * screenX = originX + (x - y) * cos(θ) * scale
 * screenY = originY + (x + y) * sin(θ) * scale - z * scale
 *
 * Solving for (x, y) given (screenX, screenY) and fixed z:
 * Let ΔX = (screenX - originX) / scale
 * Let ΔY = (screenY - originY) / scale + z
 *
 * x - y = ΔX / cos(θ)
 * x + y = ΔY / sin(θ)
 *
 * => x = 0.5 * ( ΔX / cos(θ) + ΔY / sin(θ) )
 * => y = 0.5 * ( ΔY / sin(θ) - ΔX / cos(θ) )
 *
 * @param screenPoint 2D point {x, y} in SVG coordinate space
 * @param zPlane The world-space Z plane height to project onto (default: 0)
 * @param config Isometric projection configuration
 * @returns 3D world point {x, y, z}
 */
export function screenToWorldPoint(
  screenPoint: Point2D,
  zPlane: number = 0,
  config: IsometricProjectionConfig = {}
): Point3D {
  const angleDeg = config.angleInDegrees ?? DEFAULT_ANGLE_DEG;
  const angleRad = angleDeg * DEG_TO_RAD;
  const scale = config.scale ?? 1;
  const originX = config.origin?.x ?? 0;
  const originY = config.origin?.y ?? 0;

  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const deltaX = (screenPoint.x - originX) / scale;
  const deltaY = (screenPoint.y - originY) / scale + zPlane;

  const worldX = 0.5 * (deltaX / cosA + deltaY / sinA);
  const worldY = 0.5 * (deltaY / sinA - deltaX / cosA);

  return {
    x: worldX,
    y: worldY,
    z: zPlane,
  };
}

/**
 * Converts a 2D screen-space mouse drag delta into a world-space delta on the XY plane.
 *
 * @param screenDelta {x: dx, y: dy} delta in screen/SVG coordinates
 * @param config Isometric projection configuration
 * @returns World delta {dx, dy}
 */
export function screenDeltaToWorldDelta(
  screenDelta: Point2D,
  config: IsometricProjectionConfig = {}
): { dx: number; dy: number } {
  const angleDeg = config.angleInDegrees ?? DEFAULT_ANGLE_DEG;
  const angleRad = angleDeg * DEG_TO_RAD;
  const scale = config.scale ?? 1;

  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const deltaX = screenDelta.x / scale;
  const deltaY = screenDelta.y / scale;

  const dx = 0.5 * (deltaX / cosA + deltaY / sinA);
  const dy = 0.5 * (deltaY / sinA - deltaX / cosA);

  return { dx, dy };
}

/**
 * Converts a 2D screen-space mouse drag delta into a world-space height (Z) delta.
 * Dragging upward (-screen Y) increases height (+world Z).
 *
 * @param screenDelta {x: dx, y: dy} delta in screen coordinates
 * @param config Isometric projection configuration
 * @returns Height delta dz
 */
export function screenDeltaToHeightDelta(
  screenDelta: Point2D,
  config: IsometricProjectionConfig = {}
): number {
  const scale = config.scale ?? 1;
  return -screenDelta.y / scale;
}

/**
 * Converts browser client mouse coordinates (clientX, clientY)
 * into the local coordinate system of the target SVG element.
 */
export function clientToSvgPoint(
  clientX: number,
  clientY: number,
  svgElement: SVGSVGElement
): Point2D {
  const ctm = svgElement.getScreenCTM();
  if (!ctm) {
    const rect = svgElement.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  const svgPoint = svgElement.createSVGPoint();
  svgPoint.x = clientX;
  svgPoint.y = clientY;
  const transformed = svgPoint.matrixTransform(ctm.inverse());

  return {
    x: transformed.x,
    y: transformed.y,
  };
}
