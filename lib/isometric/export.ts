import {
  Shape,
  ProjectedShape,
  IsometricProjectionConfig,
  ExportOptions,
} from './types';
import {
  DEFAULT_ANGLE_DEG,
  projectCuboid,
  projectCylinder,
  projectPrism,
  sortShapesBackToFront,
} from './projection';

/**
 * Projects a polymorphic Shape into its 2D isometric representation.
 */
export function projectShape(
  shape: Shape,
  config: IsometricProjectionConfig = {}
): ProjectedShape {
  switch (shape.type) {
    case 'cuboid':
      return projectCuboid(
        shape.position,
        shape.width,
        shape.depth,
        shape.height,
        shape.color,
        config,
        shape.id,
        shape.name
      );
    case 'cylinder':
      return projectCylinder(
        shape.position,
        shape.radius,
        shape.height,
        shape.color,
        config,
        36,
        shape.id,
        shape.name
      );
    case 'prism':
      return projectPrism(
        shape.position,
        shape.width,
        shape.depth,
        shape.height,
        shape.color,
        shape.orientation ?? 'x',
        config,
        shape.id,
        shape.name
      );
  }
}

/**
 * Projects an array of shapes in explicit array order (or depth-sorted if specified).
 * Automatically filters out invisible shapes.
 */
export function projectAllShapes(
  shapes: Shape[],
  config: IsometricProjectionConfig = {},
  sortByDepth: boolean = false
): ProjectedShape[] {
  const visibleShapes = shapes.filter((s) => s.visible !== false);
  const projected = visibleShapes.map((shape) => {
    const proj = projectShape(shape, config);
    proj.shapeData = shape;
    proj.visible = shape.visible !== false;
    return proj;
  });

  return sortByDepth ? sortShapesBackToFront(projected) : projected;
}

/**
 * Computes a tight bounding box around all projected shapes with optional padding.
 */
export function calculateShapesBoundingBox(
  projectedShapes: ProjectedShape[],
  padding: number = 40
): { minX: number; minY: number; width: number; height: number } {
  if (projectedShapes.length === 0) {
    return { minX: 0, minY: 0, width: 800, height: 600 };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const shape of projectedShapes) {
    for (const face of shape.faces) {
      for (const p of face.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
  }

  const croppedMinX = Math.floor(minX - padding);
  const croppedMinY = Math.floor(minY - padding);
  const width = Math.ceil(maxX - minX + padding * 2);
  const height = Math.ceil(maxY - minY + padding * 2);

  return {
    minX: croppedMinX,
    minY: croppedMinY,
    width: Math.max(100, width),
    height: Math.max(100, height),
  };
}

/**
 * Generates clean, standalone SVG XML string for the current shapes without any UI chrome.
 */
export function generateSvgString(
  shapes: Shape[],
  options: ExportOptions = {}
): string {
  const {
    padding = 40,
    scale = 1.5,
    backgroundColor = 'transparent',
    includeShadow = true,
  } = options;

  const config: IsometricProjectionConfig = {
    angleInDegrees: DEFAULT_ANGLE_DEG,
    scale,
    origin: { x: 0, y: 0 },
  };

  const projectedShapes = projectAllShapes(shapes, config);
  const bbox = calculateShapesBoundingBox(projectedShapes, padding);

  let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  svg += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bbox.minX} ${bbox.minY} ${bbox.width} ${bbox.height}" width="${bbox.width}" height="${bbox.height}">\n`;

  // Defs & Shadow Filter
  if (includeShadow) {
    svg += `  <defs>\n`;
    svg += `    <filter id="soft-shadow" x="-15%" y="-15%" width="130%" height="130%">\n`;
    svg += `      <feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#0F172A" flood-opacity="0.08"/>\n`;
    svg += `    </filter>\n`;
    svg += `  </defs>\n`;
  }

  // Background rect if specified
  if (backgroundColor && backgroundColor !== 'transparent') {
    svg += `  <rect x="${bbox.minX}" y="${bbox.minY}" width="${bbox.width}" height="${bbox.height}" fill="${backgroundColor}"/>\n`;
  }

  // Shapes Group
  svg += `  <g id="isometric-shapes"${includeShadow ? ' filter="url(#soft-shadow)"' : ''}>\n`;

  for (const shape of projectedShapes) {
    const opacityAttr =
      shape.shapeData?.opacity !== undefined && shape.shapeData.opacity < 1
        ? ` fill-opacity="${shape.shapeData.opacity}" opacity="${shape.shapeData.opacity}"`
        : '';
    svg += `    <g id="${shape.id}" data-name="${shape.name}"${opacityAttr}>\n`;
    for (const face of shape.faces) {
      svg += `      <polygon points="${face.pointsString}" fill="${face.fillColor}" stroke="rgba(15, 23, 42, 0.14)" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/>\n`;
    }
    svg += `    </g>\n`;
  }

  svg += `  </g>\n`;
  svg += `</svg>`;

  return svg;
}

/**
 * Downloads the current canvas illustration as an SVG file.
 */
export function downloadSvg(
  shapes: Shape[],
  filename: string = 'isometric-illustration.svg',
  options: ExportOptions = {}
): void {
  const svgString = generateSvgString(shapes, options);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Renders the clean SVG to an off-screen HTML canvas and downloads it as a PNG file.
 */
export function downloadPng(
  shapes: Shape[],
  filename: string = 'isometric-illustration.png',
  options: ExportOptions = {},
  pixelRatio: number = 2
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const svgString = generateSvgString(shapes, {
        ...options,
        backgroundColor: options.backgroundColor || '#FFFFFF',
      });

      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();

      img.onload = () => {
        const width = img.width || 800;
        const height = img.height || 600;

        const canvas = document.createElement('canvas');
        canvas.width = width * pixelRatio;
        canvas.height = height * pixelRatio;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas 2D context not available'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.scale(pixelRatio, pixelRatio);

        // Fill background
        if (options.backgroundColor && options.backgroundColor !== 'transparent') {
          ctx.fillStyle = options.backgroundColor;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);

        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            reject(new Error('Failed to generate PNG blob'));
            return;
          }

          const pngUrl = URL.createObjectURL(pngBlob);
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(pngUrl);
          resolve();
        }, 'image/png');
      };

      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };

      img.src = url;
    } catch (err) {
      reject(err);
    }
  });
}
