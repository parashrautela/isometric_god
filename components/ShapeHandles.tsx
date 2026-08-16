'use client';

import React from 'react';
import { Shape, IsometricProjectionConfig, HandleType } from '@/lib/isometric/types';
import { projectPoint3D } from '@/lib/isometric/projection';

interface ShapeHandlesProps {
  shape: Shape;
  config: IsometricProjectionConfig;
  onStartHandleDrag: (e: React.PointerEvent, handleType: HandleType) => void;
}

export default function ShapeHandles({
  shape,
  config,
  onStartHandleDrag,
}: ShapeHandlesProps) {
  const { position, height } = shape;
  const { x, y, z } = position;

  // -------------------------------------------------------------------------
  // 1. CUBOID HANDLES
  // -------------------------------------------------------------------------
  if (shape.type === 'cuboid') {
    const { width, depth } = shape;

    // Corner handle (W x D) at front-bottom corner
    const sizeCorner3D = { x: x + width, y: y + depth, z };
    const sizeHandle2D = projectPoint3D(sizeCorner3D, config);

    // Height handle (Z) at top center
    const topCenter3D = { x: x + width / 2, y: y + depth / 2, z: z + height };
    const heightHandle2D = projectPoint3D(topCenter3D, config);
    const heightStemTop = { x: heightHandle2D.x, y: heightHandle2D.y - 14 };

    return (
      <g className="shape-handles select-none pointer-events-auto">
        {/* Height stem line */}
        <line
          x1={heightHandle2D.x}
          y1={heightHandle2D.y}
          x2={heightStemTop.x}
          y2={heightStemTop.y}
          stroke="#000000"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />

        {/* Height Handle */}
        <g
          transform={`translate(${heightStemTop.x}, ${heightStemTop.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'height-z')}
          className="cursor-ns-resize group"
        >
          <circle r="14" fill="transparent" />
          <circle
            r="6.5"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="2"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
          <path
            d="M -2.5 -1 L 0 -3.5 L 2.5 -1 M -2.5 1 L 0 3.5 L 2.5 1"
            stroke="#ffffff"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Footprint Size Handle */}
        <g
          transform={`translate(${sizeHandle2D.x}, ${sizeHandle2D.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'size-xy')}
          className="cursor-nwse-resize group"
        >
          <circle r="14" fill="transparent" />
          <rect
            x="-5.5"
            y="-5.5"
            width="11"
            height="11"
            rx="2.5"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="2"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
        </g>
      </g>
    );
  }

  // -------------------------------------------------------------------------
  // 2. CYLINDER HANDLES
  // -------------------------------------------------------------------------
  if (shape.type === 'cylinder') {
    const { radius } = shape;

    // Radius handle at front-most base point (theta = pi/4)
    const radius3D = {
      x: x + radius * Math.cos(Math.PI / 4),
      y: y + radius * Math.sin(Math.PI / 4),
      z,
    };
    const radiusHandle2D = projectPoint3D(radius3D, config);

    // Height handle at top center
    const topCenter3D = { x, y, z: z + height };
    const heightHandle2D = projectPoint3D(topCenter3D, config);
    const heightStemTop = { x: heightHandle2D.x, y: heightHandle2D.y - 14 };

    return (
      <g className="shape-handles select-none pointer-events-auto">
        {/* Height stem line */}
        <line
          x1={heightHandle2D.x}
          y1={heightHandle2D.y}
          x2={heightStemTop.x}
          y2={heightStemTop.y}
          stroke="#000000"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />

        {/* Height Handle */}
        <g
          transform={`translate(${heightStemTop.x}, ${heightStemTop.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'height-z')}
          className="cursor-ns-resize group"
        >
          <circle r="14" fill="transparent" />
          <circle
            r="6.5"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="2"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
          <path
            d="M -2.5 -1 L 0 -3.5 L 2.5 -1 M -2.5 1 L 0 3.5 L 2.5 1"
            stroke="#ffffff"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Radius Handle */}
        <g
          transform={`translate(${radiusHandle2D.x}, ${radiusHandle2D.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'radius-r')}
          className="cursor-ew-resize group"
        >
          <circle r="14" fill="transparent" />
          <circle
            r="6"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="2"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
        </g>
      </g>
    );
  }

  // -------------------------------------------------------------------------
  // 3. PRISM HANDLES
  // -------------------------------------------------------------------------
  if (shape.type === 'prism') {
    const { width, depth } = shape;

    // Corner handle (W x D) at front corner
    const sizeCorner3D = { x: x + width, y: y + depth, z };
    const sizeHandle2D = projectPoint3D(sizeCorner3D, config);

    // Height handle (Z) at the high peak ridge center
    const topPeak3D = { x: x + width, y: y + depth / 2, z: z + height };
    const heightHandle2D = projectPoint3D(topPeak3D, config);
    const heightStemTop = { x: heightHandle2D.x, y: heightHandle2D.y - 14 };

    return (
      <g className="shape-handles select-none pointer-events-auto">
        {/* Height stem line */}
        <line
          x1={heightHandle2D.x}
          y1={heightHandle2D.y}
          x2={heightStemTop.x}
          y2={heightStemTop.y}
          stroke="#000000"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />

        {/* Height Handle */}
        <g
          transform={`translate(${heightStemTop.x}, ${heightStemTop.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'height-z')}
          className="cursor-ns-resize group"
        >
          <circle r="14" fill="transparent" />
          <circle
            r="6.5"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="2"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
          <path
            d="M -2.5 -1 L 0 -3.5 L 2.5 -1 M -2.5 1 L 0 3.5 L 2.5 1"
            stroke="#ffffff"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Footprint Size Handle */}
        <g
          transform={`translate(${sizeHandle2D.x}, ${sizeHandle2D.y})`}
          onPointerDown={(e) => onStartHandleDrag(e, 'size-xy')}
          className="cursor-nwse-resize group"
        >
          <circle r="14" fill="transparent" />
          <polygon
            points="0,-6 6,5 -6,5"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="1.5"
            className="transition-transform group-hover:scale-125 shadow-xs"
          />
        </g>
      </g>
    );
  }

  return null;
}
