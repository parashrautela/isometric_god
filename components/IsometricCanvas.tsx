'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Shape,
  ToolMode,
  DragState,
  HandleType,
  Point2D,
  Point3D,
  ProjectedShape,
  IsometricProjectionConfig,
  MarqueeSelection,
  ShadowStyle,
} from '@/lib/isometric/types';
import {
  DEFAULT_ANGLE_DEG,
  projectPoint3D,
} from '@/lib/isometric/projection';
import {
  screenToWorldPoint,
  screenDeltaToWorldDelta,
  screenDeltaToHeightDelta,
  clientToSvgPoint,
} from '@/lib/isometric/coordinates';
import {
  projectShape,
  projectAllShapes,
  calculateShapesBoundingBox,
  downloadSvg,
  downloadPng,
} from '@/lib/isometric/export';
import {
  HistoryState,
  initHistory,
  pushHistory,
  undoHistory,
  redoHistory,
  canUndo as checkCanUndo,
  canRedo as checkCanRedo,
} from '@/lib/isometric/history';
import {
  loadCanvasState,
  saveCanvasStateDebounced,
  clearCanvasState,
  flushPendingSave,
} from '@/lib/isometric/storage';
import {
  bringForward,
  sendBackward,
  bringToFront,
  sendToBack,
  moveLayer,
  toggleShapeVisibility,
  toggleShapeLock,
} from '@/lib/isometric/z-index';
import {
  duplicateShapes,
  copyShapes,
  pasteShapes,
  nudgeShapes,
  isMarqueeIntersectingAABB,
} from '@/lib/isometric/clipboard';
import CanvasToolbar from './CanvasToolbar';
import TopBar from './TopBar';
import ShapeHandles from './ShapeHandles';
import EmptyCanvasHint from './EmptyCanvasHint';
import LayersPanel from './LayersPanel';
import StylingPanel from './StylingPanel';
import ChatPanel from './ChatPanel';
import { AiAction, CreateShapeParams } from '@/lib/isometric/ai-tools';

export function createShapeFromParams(
  params: CreateShapeParams,
  count: number,
  fallbackColor = '#c5b0f4'
): Shape {
  const shapeCount = count;
  const pos = {
    x: Math.round(params.position.x),
    y: Math.round(params.position.y),
    z: Math.round(params.position.z),
  };
  const color = params.color || fallbackColor;
  const opacity = params.opacity ?? 1;

  if (params.type === 'cylinder') {
    return {
      id: `cylinder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: params.name || `Cylinder ${shapeCount}`,
      type: 'cylinder',
      position: pos,
      radius: params.radius ?? 35,
      height: params.height ?? 70,
      color,
      opacity,
    };
  } else if (params.type === 'prism') {
    return {
      id: `prism-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: params.name || `Prism ${shapeCount}`,
      type: 'prism',
      position: pos,
      width: params.width ?? 70,
      depth: params.depth ?? 50,
      height: params.height ?? 50,
      orientation: params.orientation || 'x',
      color,
      opacity,
    };
  } else {
    return {
      id: `cuboid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: params.name || `Cuboid ${shapeCount}`,
      type: 'cuboid',
      position: pos,
      width: params.width ?? 60,
      depth: params.depth ?? 60,
      height: params.height ?? 60,
      color,
      opacity,
    };
  }
}

// Starter scene using authentic Figma color-block pastels
const SAMPLE_STARTER_SHAPES: Shape[] = [
  {
    id: 'starter-platform',
    name: 'Base Platform',
    type: 'cuboid',
    position: { x: -140, y: -140, z: 0 },
    width: 280,
    depth: 280,
    height: 20,
    color: '#f4ecd6', // Block Cream
    opacity: 1,
  },
  {
    id: 'starter-tower',
    name: 'Tower Cuboid',
    type: 'cuboid',
    position: { x: -30, y: -120, z: 20 },
    width: 70,
    depth: 70,
    height: 130,
    color: '#c5b0f4', // Block Lilac
    opacity: 1,
  },
  {
    id: 'starter-cube',
    name: 'Accent Cube',
    type: 'cuboid',
    position: { x: -30, y: 40, z: 20 },
    width: 50,
    depth: 50,
    height: 50,
    color: '#dceeb1', // Block Lime
    opacity: 1,
  },
  {
    id: 'starter-ramp',
    name: 'Access Ramp',
    type: 'prism',
    position: { x: -120, y: -30, z: 20 },
    width: 80,
    depth: 60,
    height: 50,
    color: '#f3c9b6', // Block Coral
    orientation: 'x',
    opacity: 1,
  },
  {
    id: 'starter-column',
    name: 'Column Cylinder',
    type: 'cylinder',
    position: { x: 50, y: -40, z: 20 },
    radius: 36,
    height: 90,
    color: '#c8e6cd', // Block Mint
    opacity: 1,
  },
];

const DEFAULT_SHADOW_STYLE: ShadowStyle = {
  color: '#000000',
  opacity: 0.25,
  blur: 8,
  offsetX: 0,
  offsetY: 4,
};

const DEFAULT_STROKE_COLOR = 'rgba(0, 0, 0, 0.18)';
const DEFAULT_STROKE_WIDTH = 1;

// Unified interaction accent for selection outline, marquee, and snap feedback.
// Matches the active-tool blue in the bottom toolbar so selection reads as one system.
const SELECTION_ACCENT = '#0d99ff';

/**
 * Computes the pan/zoom that fits the given shapes inside the virtual viewBox
 * with comfortable margins. Pure helper shared by fit-to-artwork, fit-to-selection,
 * sample-scene loading, and first-load auto-fit.
 */
function computeFitView(
  targetShapes: Shape[],
  config: IsometricProjectionConfig,
  origin: Point2D,
  viewBoxWidth: number,
  viewBoxHeight: number
): { pan: Point2D; zoom: number } | null {
  if (targetShapes.length === 0) return null;
  const projected = projectAllShapes(targetShapes, config, false);
  if (projected.length === 0) return null;
  const bbox = calculateShapesBoundingBox(projected, 60);
  const fitZoom = Math.min(viewBoxWidth / bbox.width, viewBoxHeight / bbox.height) * 0.85;
  const zoom = Math.min(3.5, Math.max(0.4, Math.round(fitZoom * 100) / 100));
  const cx = bbox.minX + bbox.width / 2;
  const cy = bbox.minY + bbox.height / 2;
  return {
    pan: { x: -(cx - origin.x) * zoom, y: -(cy - origin.y) * zoom },
    zoom,
  };
}

interface IsometricCanvasProps {
  initialScale?: number;
  showGrid?: boolean;
}

export default function IsometricCanvas({
  initialScale = 1.5,
  showGrid: initialShowGrid = true,
}: IsometricCanvasProps) {
  // 1. Shapes and multi-selection state (hydrated cleanly on client mount)
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
  const [isLayersOpen, setIsLayersOpen] = useState<boolean>(true);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [marquee, setMarquee] = useState<MarqueeSelection | null>(null);
  // Mirrors `marquee` synchronously so the pointerup handler always reads the
  // latest rectangle even if it fires before the next state-driven re-render
  // (the effect below re-subscribes on every marquee update during a drag,
  // which otherwise risks pointerup running against a stale closure).
  const marqueeRef = useRef<MarqueeSelection | null>(null);

  const isHydrated = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Responsive layout: track viewport width so panels can dock, collapse to a
  // rail, or become overlays instead of starving the canvas at narrow widths.
  // Initialized to a desktop width for SSR; corrected on mount.
  const [viewportWidth, setViewportWidth] = useState<number>(1440);
  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update);
    // ResizeObserver on <html> catches viewport changes that don't fire a
    // window resize event (device emulation, some zoom/window-manager cases).
    const observer = new ResizeObserver(update);
    observer.observe(document.documentElement);
    return () => {
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, []);
  const effectiveWidth = isHydrated ? viewportWidth : 1440;
  const layersDocked = effectiveWidth >= 1024;
  const propsDocked = effectiveWidth >= 768;
  const chatDocked = effectiveWidth >= 1280;

  // Narrow viewports get a separate overlay-open state instead of mutating the
  // docked preference: shrinking auto-shows the rail (overlay defaults closed),
  // and widening restores the user's docked panel — no sticky forced collapse.
  const [isLayersOverlayOpen, setIsLayersOverlayOpen] = useState<boolean>(false);

  // 2. Undo / Redo History State
  const [history, setHistory] = useState<HistoryState<Shape[]>>(() => initHistory<Shape[]>([]));
  const historyRef = useRef<HistoryState<Shape[]>>(history);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  // 3. In-memory clipboard & Nudge debounce refs
  const clipboardRef = useRef<Shape[]>([]);
  const nudgeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 4. Tool & Active Color state (Default to Figma Block Lilac)
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [activeColor, setActiveColor] = useState<string>('#c5b0f4');
  const [showGrid, setShowGrid] = useState<boolean>(initialShowGrid);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // 5. Viewport (Pan & Zoom) state
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1.0);
  const [mouseWorldPos, setMouseWorldPos] = useState<Point3D | null>(null);

  // Hydrate persisted canvas state on client mount (avoids Next.js SSR hydration mismatch)
  useEffect(() => {
    const saved = loadCanvasState();
    if (saved && Array.isArray(saved.shapes) && saved.shapes.length > 0) {
      setShapes(saved.shapes);
      const initialHist = initHistory<Shape[]>(saved.shapes);
      setHistory(initialHist);
      historyRef.current = initialHist;
      if (saved.viewState?.pan && saved.viewState?.zoom) {
        setPan(saved.viewState.pan);
        setZoom(saved.viewState.zoom);
      } else {
        // No saved viewport: auto-fit the artwork so it opens visually dominant
        // instead of small and off-center. (projectionConfig/origin are safe to
        // reference here — the effect runs after the whole component body.)
        const fit = computeFitView(saved.shapes, projectionConfig, origin, viewBoxWidth, viewBoxHeight);
        if (fit) {
          setPan(fit.pan);
          setZoom(fit.zoom);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 6. Drag & Interaction state
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);

  const updateDragState = useCallback((state: DragState | null) => {
    dragStateRef.current = state;
    setDragState(state);
  }, []);

  // Refs
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  // Fixed coordinate virtual viewBox
  const viewBoxWidth = 1400;
  const viewBoxHeight = 950;
  const origin = useMemo<Point2D>(() => ({
    x: viewBoxWidth / 2,
    y: viewBoxHeight / 2 + 50,
  }), []);

  // Base projection config
  const projectionConfig = useMemo<IsometricProjectionConfig>(() => ({
    angleInDegrees: DEFAULT_ANGLE_DEG,
    scale: initialScale,
    origin,
  }), [initialScale, origin]);

  // Selected shape objects
  const selectedShapes = useMemo(() => {
    return shapes.filter((s) => selectedShapeIds.includes(s.id));
  }, [shapes, selectedShapeIds]);

  // Shapes that need an SVG shadow filter definition
  const shapesWithShadow = useMemo(() => {
    return shapes.filter((s) => s.dropShadow || s.innerShadow);
  }, [shapes]);

  const singleSelectedShape = useMemo(() => {
    return selectedShapes.length === 1 ? selectedShapes[0] : null;
  }, [selectedShapes]);

  // -------------------------------------------------------------------------
  // Mount effect for beforeunload save flush
  // -------------------------------------------------------------------------
  useEffect(() => {
    const handleBeforeUnload = () => {
      flushPendingSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Helper to commit a state change to history and debounced persistence
  const commitShapeChange = useCallback(
    (newShapes: Shape[]) => {
      setShapes(newShapes);
      setHistory((prev) => {
        const nextHist = pushHistory(prev, newShapes);
        historyRef.current = nextHist;
        return nextHist;
      });
      saveCanvasStateDebounced(newShapes, { pan, zoom });
    },
    [pan, zoom]
  );

  // -------------------------------------------------------------------------
  // Selection Handlers (Single & Multi-Select)
  // -------------------------------------------------------------------------
  const handleSelectShape = useCallback((id: string, isShift: boolean) => {
    setSelectedShapeIds((prev) => {
      if (isShift) {
        return prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id];
      }
      return [id];
    });
  }, []);

  // -------------------------------------------------------------------------
  // Undo & Redo Handlers
  // -------------------------------------------------------------------------
  const canUndo = checkCanUndo(history);
  const canRedo = checkCanRedo(history);

  const handleUndo = useCallback(() => {
    if (!checkCanUndo(historyRef.current)) return;
    const nextHist = undoHistory(historyRef.current);
    setHistory(nextHist);
    historyRef.current = nextHist;
    setShapes(nextHist.present);
    setSelectedShapeIds([]);
    saveCanvasStateDebounced(nextHist.present, { pan, zoom });
  }, [pan, zoom]);

  const handleRedo = useCallback(() => {
    if (!checkCanRedo(historyRef.current)) return;
    const nextHist = redoHistory(historyRef.current);
    setHistory(nextHist);
    historyRef.current = nextHist;
    setShapes(nextHist.present);
    setSelectedShapeIds([]);
    saveCanvasStateDebounced(nextHist.present, { pan, zoom });
  }, [pan, zoom]);

  // -------------------------------------------------------------------------
  // Layer Z-Order Actions
  // -------------------------------------------------------------------------
  const handleBringForward = useCallback(
    (id: string) => {
      const next = bringForward(shapes, id);
      if (next !== shapes) commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleSendBackward = useCallback(
    (id: string) => {
      const next = sendBackward(shapes, id);
      if (next !== shapes) commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleBringToFront = useCallback(
    (id: string) => {
      const next = bringToFront(shapes, id);
      if (next !== shapes) commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleSendToBack = useCallback(
    (id: string) => {
      const next = sendToBack(shapes, id);
      if (next !== shapes) commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleMoveLayer = useCallback(
    (fromIndex: number, toIndex: number) => {
      const next = moveLayer(shapes, fromIndex, toIndex);
      if (next !== shapes) commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleToggleVisibility = useCallback(
    (id: string) => {
      const next = toggleShapeVisibility(shapes, id);
      commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  const handleToggleLock = useCallback(
    (id: string) => {
      const next = toggleShapeLock(shapes, id);
      commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  // -------------------------------------------------------------------------
  // Properties Panel: generic field update (name, transform, size)
  // -------------------------------------------------------------------------
  const handleUpdateShape = useCallback(
    (id: string, updates: Partial<Shape>) => {
      const next = shapes.map((s) => (s.id === id ? ({ ...s, ...updates } as Shape) : s));
      commitShapeChange(next);
    },
    [shapes, commitShapeChange]
  );

  // -------------------------------------------------------------------------
  // Shadow controls (Drop Shadow / Inner Shadow) — applies to all selected shapes
  // -------------------------------------------------------------------------
  const handleToggleShadow = useCallback(
    (kind: 'dropShadow' | 'innerShadow', enabled: boolean) => {
      if (selectedShapeIds.length === 0) return;
      const selectedSet = new Set(selectedShapeIds);
      const next = shapes.map((s) =>
        selectedSet.has(s.id)
          ? { ...s, [kind]: enabled ? (s[kind] ?? DEFAULT_SHADOW_STYLE) : null }
          : s
      );
      commitShapeChange(next as Shape[]);
    },
    [shapes, selectedShapeIds, commitShapeChange]
  );

  const handleChangeShadow = useCallback(
    (kind: 'dropShadow' | 'innerShadow', updates: Partial<ShadowStyle>, isFinal: boolean) => {
      if (selectedShapeIds.length === 0) return;
      const selectedSet = new Set(selectedShapeIds);
      const next = shapes.map((s) => {
        if (!selectedSet.has(s.id)) return s;
        const current = s[kind] ?? DEFAULT_SHADOW_STYLE;
        return { ...s, [kind]: { ...current, ...updates } };
      });
      if (isFinal) {
        commitShapeChange(next as Shape[]);
      } else {
        setShapes(next as Shape[]);
      }
    },
    [shapes, selectedShapeIds, commitShapeChange]
  );

  // -------------------------------------------------------------------------
  // Duplicate, Copy, Paste & Nudge Handlers
  // -------------------------------------------------------------------------
  const handleDuplicate = useCallback(() => {
    if (selectedShapeIds.length === 0) return;
    const { updatedShapes, newSelectedIds } = duplicateShapes(shapes, selectedShapeIds);
    commitShapeChange(updatedShapes);
    setSelectedShapeIds(newSelectedIds);
  }, [shapes, selectedShapeIds, commitShapeChange]);

  const handleCopy = useCallback(() => {
    if (selectedShapeIds.length === 0) return;
    clipboardRef.current = copyShapes(shapes, selectedShapeIds);
  }, [shapes, selectedShapeIds]);

  const handlePaste = useCallback(() => {
    if (clipboardRef.current.length === 0) return;
    const { updatedShapes, newSelectedIds } = pasteShapes(shapes, clipboardRef.current);
    commitShapeChange(updatedShapes);
    setSelectedShapeIds(newSelectedIds);
  }, [shapes, commitShapeChange]);

  const handleNudge = useCallback(
    (dx: number, dy: number) => {
      if (selectedShapeIds.length === 0) return;
      const next = nudgeShapes(shapes, selectedShapeIds, { dx, dy });
      setShapes(next);

      // Debounce history snapshot for rapid keypresses
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = setTimeout(() => {
        setHistory((h) => {
          const nextH = pushHistory(h, next);
          historyRef.current = nextH;
          return nextH;
        });
        saveCanvasStateDebounced(next, { pan, zoom });
      }, 250);
    },
    [shapes, selectedShapeIds, pan, zoom]
  );

  // -------------------------------------------------------------------------
  // Clear Canvas & Load Sample Scene
  // -------------------------------------------------------------------------
  const handleClearCanvas = useCallback(() => {
    if (shapes.length === 0) return;
    commitShapeChange([]);
    setSelectedShapeIds([]);
    clearCanvasState();
  }, [shapes.length, commitShapeChange]);

  const handleAddSampleStarter = useCallback(() => {
    commitShapeChange(SAMPLE_STARTER_SHAPES);
    // Fit the freshly loaded scene so it opens centered and visually dominant.
    const fit = computeFitView(SAMPLE_STARTER_SHAPES, projectionConfig, origin, viewBoxWidth, viewBoxHeight);
    if (fit) {
      setZoom(fit.zoom);
      setPan(fit.pan);
      saveCanvasStateDebounced(SAMPLE_STARTER_SHAPES, { pan: fit.pan, zoom: fit.zoom });
    }
  }, [commitShapeChange, projectionConfig, origin, viewBoxWidth, viewBoxHeight]);

  // -------------------------------------------------------------------------
  // Project shapes in explicit array stacking order
  // -------------------------------------------------------------------------
  const projectedShapes = useMemo<ProjectedShape[]>(() => {
    return projectAllShapes(shapes, projectionConfig, false);
  }, [shapes, projectionConfig]);

  // -------------------------------------------------------------------------
  // Ghost preview for Click-to-Place mode (Cuboid, Cylinder, Prism)
  // -------------------------------------------------------------------------
  const ghostProjectedShape = useMemo<ProjectedShape | null>(() => {
    if (!toolMode.startsWith('place-') || !mouseWorldPos) return null;

    const ghostOrigin = {
      x: Math.round((mouseWorldPos.x - 30) / 10) * 10,
      y: Math.round((mouseWorldPos.y - 30) / 10) * 10,
      z: 0,
    };

    let ghostShape: Shape;
    if (toolMode === 'place-cylinder') {
      ghostShape = {
        id: 'ghost-preview',
        name: 'New Cylinder',
        type: 'cylinder',
        position: { x: Math.round(mouseWorldPos.x / 10) * 10, y: Math.round(mouseWorldPos.y / 10) * 10, z: 0 },
        radius: 35,
        height: 70,
        color: activeColor,
        opacity: 1,
      };
    } else if (toolMode === 'place-prism') {
      ghostShape = {
        id: 'ghost-preview',
        name: 'New Prism',
        type: 'prism',
        position: ghostOrigin,
        width: 70,
        depth: 50,
        height: 50,
        color: activeColor,
        orientation: 'x',
        opacity: 1,
      };
    } else {
      ghostShape = {
        id: 'ghost-preview',
        name: 'New Cuboid',
        type: 'cuboid',
        position: ghostOrigin,
        width: 60,
        depth: 60,
        height: 60,
        color: activeColor,
        opacity: 1,
      };
    }

    return projectShape(ghostShape, projectionConfig);
  }, [toolMode, mouseWorldPos, activeColor, projectionConfig]);

  // -------------------------------------------------------------------------
  // Background Isometric Grid Lines
  // -------------------------------------------------------------------------
  const gridLines = useMemo(() => {
    if (!showGrid) return [];

    const lines: Array<{ id: string; d: string }> = [];
    const gridSize = 40;
    const gridRange = 360;

    for (let y = -gridRange; y <= gridRange; y += gridSize) {
      const p1 = projectPoint3D({ x: -gridRange, y, z: 0 }, projectionConfig);
      const p2 = projectPoint3D({ x: gridRange, y, z: 0 }, projectionConfig);
      lines.push({
        id: `grid-x-${y}`,
        d: `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      });
    }

    for (let x = -gridRange; x <= gridRange; x += gridSize) {
      const p1 = projectPoint3D({ x, y: -gridRange, z: 0 }, projectionConfig);
      const p2 = projectPoint3D({ x, y: gridRange, z: 0 }, projectionConfig);
      lines.push({
        id: `grid-y-${x}`,
        d: `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      });
    }

    return lines;
  }, [showGrid, projectionConfig]);

  // -------------------------------------------------------------------------
  // Helper: Convert client coordinates to World coordinates
  // -------------------------------------------------------------------------
  const getClientWorldPoint = useCallback(
    (clientX: number, clientY: number, zPlane: number = 0): Point3D | null => {
      if (!svgRef.current) return null;
      const svgPoint = clientToSvgPoint(clientX, clientY, svgRef.current);
      const canvasPoint: Point2D = {
        x: (svgPoint.x - origin.x - pan.x) / zoom + origin.x,
        y: (svgPoint.y - origin.y - pan.y) / zoom + origin.y,
      };
      return screenToWorldPoint(canvasPoint, zPlane, projectionConfig);
    },
    [origin, pan, zoom, projectionConfig]
  );

  // -------------------------------------------------------------------------
  // Interaction Handlers
  // -------------------------------------------------------------------------

  // 1. Delete selected shape(s)
  const handleDeleteShape = useCallback(
    (idToDelete: string) => {
      const nextShapes = shapes.filter((s) => s.id !== idToDelete);
      commitShapeChange(nextShapes);
      setSelectedShapeIds((prev) => prev.filter((id) => id !== idToDelete));
    },
    [shapes, commitShapeChange]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedShapeIds.length > 0) {
      const selectedSet = new Set(selectedShapeIds);
      const nextShapes = shapes.filter((s) => !selectedSet.has(s.id));
      commitShapeChange(nextShapes);
      setSelectedShapeIds([]);
    }
  }, [selectedShapeIds, shapes, commitShapeChange]);

  // 2. Change color of selected shapes or active color
  const handleChangeColor = useCallback(
    (color: string) => {
      setActiveColor(color);
      if (selectedShapeIds.length > 0) {
        const selectedSet = new Set(selectedShapeIds);
        const nextShapes = shapes.map((s) =>
          selectedSet.has(s.id) ? { ...s, color } : s
        );
        commitShapeChange(nextShapes);
      }
    },
    [selectedShapeIds, shapes, commitShapeChange]
  );

  // 3. Change opacity of selected shapes
  const handleChangeOpacity = useCallback(
    (opacity: number, isFinal: boolean) => {
      if (selectedShapeIds.length === 0) return;
      const selectedSet = new Set(selectedShapeIds);
      const nextShapes = shapes.map((s) =>
        selectedSet.has(s.id) ? { ...s, opacity } : s
      );

      if (isFinal) {
        commitShapeChange(nextShapes);
      } else {
        setShapes(nextShapes);
      }
    },
    [selectedShapeIds, shapes, commitShapeChange]
  );

  // 3b. Change stroke color / width of selected shapes
  const handleChangeStrokeColor = useCallback(
    (color: string) => {
      if (selectedShapeIds.length === 0) return;
      const selectedSet = new Set(selectedShapeIds);
      const nextShapes = shapes.map((s) =>
        selectedSet.has(s.id) ? { ...s, strokeColor: color } : s
      );
      commitShapeChange(nextShapes);
    },
    [selectedShapeIds, shapes, commitShapeChange]
  );

  const handleChangeStrokeWidth = useCallback(
    (width: number) => {
      if (selectedShapeIds.length === 0) return;
      const selectedSet = new Set(selectedShapeIds);
      const nextShapes = shapes.map((s) =>
        selectedSet.has(s.id) ? { ...s, strokeWidth: Math.max(0, width) } : s
      );
      commitShapeChange(nextShapes);
    },
    [selectedShapeIds, shapes, commitShapeChange]
  );

  // 3c. AI Assistant Actions Execution Dispatcher
  const handleExecuteAiActions = useCallback(
    (actions: AiAction[]) => {
      if (!actions || actions.length === 0) return;

      let currentShapes = [...shapes];
      let newSelectedIds = [...selectedShapeIds];

      for (const action of actions) {
        switch (action.type) {
          case 'create_shape': {
            const newShape = createShapeFromParams(
              action.params,
              currentShapes.length + 1,
              activeColor
            );
            currentShapes = [...currentShapes, newShape];
            newSelectedIds = [newShape.id];
            break;
          }
          case 'update_shape': {
            const { id, updates } = action.params;
            currentShapes = currentShapes.map((s) =>
              s.id === id ? ({ ...s, ...updates } as Shape) : s
            );
            break;
          }
          case 'set_color': {
            const targetIds = new Set(action.params.ids);
            currentShapes = currentShapes.map((s) =>
              targetIds.has(s.id) ? { ...s, color: action.params.color } : s
            );
            break;
          }
          case 'set_opacity': {
            const targetIds = new Set(action.params.ids);
            currentShapes = currentShapes.map((s) =>
              targetIds.has(s.id) ? { ...s, opacity: action.params.opacity } : s
            );
            break;
          }
          case 'set_stroke': {
            const targetIds = new Set(action.params.ids);
            currentShapes = currentShapes.map((s) => {
              if (!targetIds.has(s.id)) return s;
              return {
                ...s,
                ...(action.params.color !== undefined ? { strokeColor: action.params.color } : {}),
                ...(action.params.width !== undefined ? { strokeWidth: action.params.width } : {}),
              };
            });
            break;
          }
          case 'set_shadow': {
            const targetIds = new Set(action.params.ids);
            currentShapes = currentShapes.map((s) => {
              if (!targetIds.has(s.id)) return s;
              if (!action.params.enabled) {
                return {
                  ...s,
                  [action.params.kind]: null,
                };
              }
              const shadowStyle: ShadowStyle = {
                color: action.params.color || DEFAULT_SHADOW_STYLE.color,
                opacity: action.params.opacity ?? DEFAULT_SHADOW_STYLE.opacity,
                blur: action.params.blur ?? DEFAULT_SHADOW_STYLE.blur,
                offsetX: action.params.offsetX ?? DEFAULT_SHADOW_STYLE.offsetX,
                offsetY: action.params.offsetY ?? DEFAULT_SHADOW_STYLE.offsetY,
              };
              return {
                ...s,
                [action.params.kind]: shadowStyle,
              };
            });
            break;
          }
          case 'delete_shape': {
            const deleteSet = new Set(action.params.ids);
            currentShapes = currentShapes.filter((s) => !deleteSet.has(s.id));
            newSelectedIds = newSelectedIds.filter((id) => !deleteSet.has(id));
            break;
          }
          case 'select_shape': {
            newSelectedIds = action.params.ids.filter((id) =>
              currentShapes.some((s) => s.id === id)
            );
            break;
          }
          case 'duplicate_shape': {
            const dupResult = duplicateShapes(currentShapes, action.params.ids);
            currentShapes = dupResult.updatedShapes;
            newSelectedIds = dupResult.newSelectedIds;
            break;
          }
          case 'clear_canvas': {
            currentShapes = [];
            newSelectedIds = [];
            break;
          }
        }
      }

      commitShapeChange(currentShapes);
      setSelectedShapeIds(newSelectedIds);
    },
    [shapes, selectedShapeIds, activeColor, commitShapeChange]
  );

  // 4. Reset view & Zoom controls
  const handleResetView = useCallback(() => {
    setPan({ x: 0, y: 0 });
    setZoom(1.0);
  }, []);

  // Applies a computed fit view and persists it alongside the current shapes.
  const applyFitView = useCallback(
    (targetShapes: Shape[]) => {
      const fit = computeFitView(targetShapes, projectionConfig, origin, viewBoxWidth, viewBoxHeight);
      if (!fit) return false;
      setZoom(fit.zoom);
      setPan(fit.pan);
      saveCanvasStateDebounced(shapes, { pan: fit.pan, zoom: fit.zoom });
      return true;
    },
    [shapes, projectionConfig, origin, viewBoxWidth, viewBoxHeight]
  );

  const handleFitToArtwork = useCallback(() => {
    if (!applyFitView(shapes)) handleResetView();
  }, [shapes, applyFitView, handleResetView]);

  const handleFitToSelection = useCallback(() => {
    applyFitView(selectedShapes);
  }, [selectedShapes, applyFitView]);

  const handleResetZoom100 = useCallback(() => {
    setZoom(1.0);
    saveCanvasStateDebounced(shapes, { pan, zoom: 1.0 });
  }, [shapes, pan]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(3.5, Math.round((z + 0.15) * 100) / 100));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(0.4, Math.round((z - 0.15) * 100) / 100));
  }, []);

  // 5. Export Handlers (SVG & PNG)
  const handleExportSvg = useCallback(() => {
    downloadSvg(shapes, 'isometric-illustration.svg', {
      padding: 40,
      scale: initialScale,
      backgroundColor: '#ffffff',
      includeShadow: false,
    });
  }, [shapes, initialScale]);

  const handleExportPng = useCallback(async () => {
    setIsExporting(true);
    try {
      await downloadPng(
        shapes,
        'isometric-illustration.png',
        {
          padding: 40,
          scale: initialScale,
          backgroundColor: '#ffffff',
          includeShadow: false,
        },
        2
      );
    } catch (err) {
      console.error('Failed to export PNG:', err);
    } finally {
      setIsExporting(false);
    }
  }, [shapes, initialScale]);

  // 6. Pointer down on a shape (Select / Start Group Move Drag)
  const handleShapePointerDown = (e: React.PointerEvent, shapeId: string) => {
    if (toolMode.startsWith('place-')) return;

    const shape = shapes.find((s) => s.id === shapeId);
    if (!shape || shape.visible === false || shape.locked) return;

    e.stopPropagation();

    const isShift = e.shiftKey || e.metaKey || e.ctrlKey;
    let targetIds = selectedShapeIds;

    if (isShift) {
      targetIds = selectedShapeIds.includes(shapeId)
        ? selectedShapeIds.filter((id) => id !== shapeId)
        : [...selectedShapeIds, shapeId];
      setSelectedShapeIds(targetIds);
    } else if (!selectedShapeIds.includes(shapeId)) {
      targetIds = [shapeId];
      setSelectedShapeIds(targetIds);
    }

    // Build initial shapes map for group drag
    const initialMap: Record<string, Shape> = {};
    targetIds.forEach((id) => {
      const s = shapes.find((item) => item.id === id);
      if (s) initialMap[id] = { ...s };
    });

    isDraggingRef.current = false;
    updateDragState({
      type: 'move-shape',
      startClientX: e.clientX,
      startClientY: e.clientY,
      shapeId,
      initialShape: { ...shape },
      initialShapesMap: initialMap,
    });
  };

  // 7. Pointer down on a resize handle (Single selected shape only)
  const handleStartHandleDrag = (e: React.PointerEvent, handleType: HandleType) => {
    e.stopPropagation();
    if (!singleSelectedShape) return;

    isDraggingRef.current = true;
    updateDragState({
      type: 'resize-handle',
      handleType,
      startClientX: e.clientX,
      startClientY: e.clientY,
      shapeId: singleSelectedShape.id,
      initialShape: { ...singleSelectedShape },
    });
  };

  // 8. Pointer down on background canvas (Marquee Drag / Deselect / Pan)
  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (toolMode.startsWith('place-')) return;

    if (svgRef.current) {
      const svgPoint = clientToSvgPoint(e.clientX, e.clientY, svgRef.current);
      // Canvas coordinate in virtual viewBox
      const canvasX = (svgPoint.x - origin.x - pan.x) / zoom + origin.x;
      const canvasY = (svgPoint.y - origin.y - pan.y) / zoom + origin.y;

      if (!e.shiftKey) {
        setSelectedShapeIds([]);
      }

      isDraggingRef.current = false;
      const initialMarquee = {
        startX: canvasX,
        startY: canvasY,
        currentX: canvasX,
        currentY: canvasY,
      };
      marqueeRef.current = initialMarquee;
      setMarquee(initialMarquee);

      updateDragState({
        type: 'marquee-select',
        startClientX: e.clientX,
        startClientY: e.clientY,
        initialPan: { ...pan },
      });
    }
  };

  // 9. Global pointer move & pointer up listeners
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const worldPos = getClientWorldPoint(e.clientX, e.clientY, 0);
      if (worldPos) {
        setMouseWorldPos(worldPos);
      }

      const activeDrag = dragStateRef.current;
      if (!activeDrag) return;

      const deltaScreenX = (e.clientX - activeDrag.startClientX) / zoom;
      const deltaScreenY = (e.clientY - activeDrag.startClientY) / zoom;

      if (Math.abs(deltaScreenX) > 2 || Math.abs(deltaScreenY) > 2) {
        isDraggingRef.current = true;
      }

      // Action A: Marquee Select Drag
      if (activeDrag.type === 'marquee-select' && svgRef.current) {
        const svgPoint = clientToSvgPoint(e.clientX, e.clientY, svgRef.current);
        const canvasX = (svgPoint.x - origin.x - pan.x) / zoom + origin.x;
        const canvasY = (svgPoint.y - origin.y - pan.y) / zoom + origin.y;

        if (marqueeRef.current) {
          marqueeRef.current = { ...marqueeRef.current, currentX: canvasX, currentY: canvasY };
        }
        setMarquee((prev) =>
          prev ? { ...prev, currentX: canvasX, currentY: canvasY } : null
        );
      }

      // Action B: Group Move Shapes
      else if (activeDrag.type === 'move-shape' && activeDrag.initialShapesMap) {
        const worldDelta = screenDeltaToWorldDelta(
          { x: deltaScreenX, y: deltaScreenY },
          projectionConfig
        );
        const map = activeDrag.initialShapesMap;

        setShapes((prev) =>
          prev.map((s) => {
            const initial = map[s.id];
            if (!initial) return s;
            return {
              ...s,
              position: {
                x: Math.round(initial.position.x + worldDelta.dx),
                y: Math.round(initial.position.y + worldDelta.dy),
                z: initial.position.z,
              },
            };
          })
        );
      }

      // Action C: Resize Handle (Single shape)
      else if (activeDrag.type === 'resize-handle' && activeDrag.initialShape && activeDrag.handleType) {
        const initial = activeDrag.initialShape;

        // 1. Footprint Resize Handle (size-xy for Cuboid & Prism)
        if (activeDrag.handleType === 'size-xy' && (initial.type === 'cuboid' || initial.type === 'prism')) {
          const worldDelta = screenDeltaToWorldDelta(
            { x: deltaScreenX, y: deltaScreenY },
            projectionConfig
          );

          setShapes((prev) =>
            prev.map((s) =>
              s.id === initial.id
                ? {
                    ...s,
                    width: Math.max(20, Math.round(initial.width + worldDelta.dx)),
                    depth: Math.max(20, Math.round(initial.depth + worldDelta.dy)),
                  }
                : s
            )
          );
        }

        // 2. Radius Handle (radius-r for Cylinder)
        else if (activeDrag.handleType === 'radius-r' && initial.type === 'cylinder') {
          const worldDelta = screenDeltaToWorldDelta(
            { x: deltaScreenX, y: deltaScreenY },
            projectionConfig
          );
          const rDelta = (worldDelta.dx + worldDelta.dy) / 2;

          setShapes((prev) =>
            prev.map((s) =>
              s.id === initial.id
                ? {
                    ...s,
                    radius: Math.max(15, Math.round(initial.radius + rDelta)),
                  }
                : s
            )
          );
        }

        // 3. Height Handle (height-z for all shape types)
        else if (activeDrag.handleType === 'height-z') {
          const heightDelta = screenDeltaToHeightDelta(
            { x: deltaScreenX, y: deltaScreenY },
            projectionConfig
          );

          setShapes((prev) =>
            prev.map((s) =>
              s.id === initial.id
                ? {
                    ...s,
                    height: Math.max(10, Math.round(initial.height + heightDelta)),
                  }
                : s
            )
          );
        }
      }

      // Action D: Pan Canvas
      else if (activeDrag.type === 'pan-canvas' && activeDrag.initialPan) {
        setPan({
          x: activeDrag.initialPan.x + (e.clientX - activeDrag.startClientX),
          y: activeDrag.initialPan.y + (e.clientY - activeDrag.startClientY),
        });
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const activeDrag = dragStateRef.current;

      // 1. Marquee selection completion
      if (activeDrag && activeDrag.type === 'marquee-select') {
        const finalMarquee = marqueeRef.current;
        if (finalMarquee && isDraggingRef.current) {
          const mRect = {
            x1: finalMarquee.startX,
            y1: finalMarquee.startY,
            x2: finalMarquee.currentX,
            y2: finalMarquee.currentY,
          };

          const intersectingIds: string[] = [];
          projectedShapes.forEach((pShape) => {
            if (pShape.shapeData?.visible === false || pShape.shapeData?.locked) return;
            if (isMarqueeIntersectingAABB(mRect, pShape.bounds)) {
              intersectingIds.push(pShape.id);
            }
          });

          setSelectedShapeIds((prev) => {
            if (e.shiftKey) {
              const combined = new Set([...prev, ...intersectingIds]);
              return Array.from(combined);
            }
            return intersectingIds;
          });
        }
        marqueeRef.current = null;
        setMarquee(null);
      }

      // 2. Click to place action completion
      else if (toolMode.startsWith('place-')) {
        const worldPos = getClientWorldPoint(e.clientX, e.clientY, 0);
        if (worldPos) {
          const isCylinder = toolMode === 'place-cylinder';
          const isPrism = toolMode === 'place-prism';
          const newShape = createShapeFromParams(
            {
              type: isCylinder ? 'cylinder' : isPrism ? 'prism' : 'cuboid',
              position: isCylinder
                ? { x: Math.round(worldPos.x / 10) * 10, y: Math.round(worldPos.y / 10) * 10, z: 0 }
                : {
                    x: Math.round((worldPos.x - 30) / 10) * 10,
                    y: Math.round((worldPos.y - 30) / 10) * 10,
                    z: 0,
                  },
              height: isCylinder ? 70 : isPrism ? 50 : 60,
              width: isCylinder ? undefined : isPrism ? 70 : 60,
              depth: isCylinder ? undefined : isPrism ? 50 : 60,
              radius: isCylinder ? 35 : undefined,
              color: activeColor,
            },
            shapes.length + 1,
            activeColor
          );

          setShapes((prev) => {
            const nextShapes = [...prev, newShape];
            setHistory((h) => {
              const nextH = pushHistory(h, nextShapes);
              historyRef.current = nextH;
              return nextH;
            });
            saveCanvasStateDebounced(nextShapes, { pan, zoom });
            return nextShapes;
          });

          setSelectedShapeIds([newShape.id]);
          setToolMode('select');
        }
      }

      // 3. Drag Move or Resize completion -> commit snapshot to history
      else if (activeDrag && (activeDrag.type === 'move-shape' || activeDrag.type === 'resize-handle') && isDraggingRef.current) {
        setShapes((currentShapes) => {
          setHistory((h) => {
            const nextH = pushHistory(h, currentShapes);
            historyRef.current = nextH;
            return nextH;
          });
          saveCanvasStateDebounced(currentShapes, { pan, zoom });
          return currentShapes;
        });
      }

      // 4. Pan completion -> save viewport state
      else if (activeDrag && activeDrag.type === 'pan-canvas') {
        saveCanvasStateDebounced(shapes, { pan, zoom });
      }

      updateDragState(null);
      isDraggingRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    toolMode,
    zoom,
    shapes,
    activeColor,
    projectionConfig,
    getClientWorldPoint,
    updateDragState,
    pan,
    projectedShapes,
    origin,
  ]);

  // 10. Trackpad & Wheel Navigation — mirrors Figma:
  //     - Two-finger trackpad scroll (or a plain mouse wheel) pans the canvas.
  //     - Pinch-to-zoom on a trackpad (and Cmd/Ctrl + wheel) zooms centered on the cursor.
  //     Attached as a native, non-passive listener so preventDefault() actually
  //     stops the browser page from scrolling/zooming during the gesture —
  //     React's onWheel is passive by default and can't do this reliably.
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();

      if (e.ctrlKey || e.metaKey) {
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        const newZoom = Math.min(3.5, Math.max(0.4, Math.round(zoom * zoomFactor * 100) / 100));

        if (newZoom !== zoom) {
          const svgPoint = clientToSvgPoint(e.clientX, e.clientY, svgEl);
          const newPanX = svgPoint.x - (svgPoint.x - pan.x - origin.x) * (newZoom / zoom) - origin.x;
          const newPanY = svgPoint.y - (svgPoint.y - pan.y - origin.y) * (newZoom / zoom) - origin.y;

          setZoom(newZoom);
          setPan({ x: newPanX, y: newPanY });
          saveCanvasStateDebounced(shapes, { pan: { x: newPanX, y: newPanY }, zoom: newZoom });
        }
        return;
      }

      const newPan = { x: pan.x - e.deltaX, y: pan.y - e.deltaY };
      setPan(newPan);
      saveCanvasStateDebounced(shapes, { pan: newPan, zoom });
    };

    svgEl.addEventListener('wheel', onWheelNative, { passive: false });
    return () => svgEl.removeEventListener('wheel', onWheelNative);
  }, [zoom, pan, shapes, origin]);

  // 11. Keyboard shortcuts (Undo, Redo, Duplicate, Copy, Paste, Nudge, Z-Order, Tools, Delete)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in a text input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const isMeta = e.metaKey || e.ctrlKey;

      // Undo / Redo
      if (isMeta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if (isMeta && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }

      // Duplicate (Cmd/Ctrl + D)
      else if (isMeta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
      }

      // Copy (Cmd/Ctrl + C)
      else if (isMeta && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
      }

      // Paste (Cmd/Ctrl + V)
      else if (isMeta && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
      }

      // Arrow-Key Precision Nudge
      else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (selectedShapeIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowUp') handleNudge(0, -step);
          else if (e.key === 'ArrowDown') handleNudge(0, step);
          else if (e.key === 'ArrowLeft') handleNudge(-step, 0);
          else if (e.key === 'ArrowRight') handleNudge(step, 0);
        }
      }

      // Z-Order Shortcuts: [ and ]
      else if (selectedShapeIds.length > 0 && e.key === ']') {
        e.preventDefault();
        selectedShapeIds.forEach((id) => {
          if (isMeta) handleBringToFront(id);
          else handleBringForward(id);
        });
      } else if (selectedShapeIds.length > 0 && e.key === '[') {
        e.preventDefault();
        selectedShapeIds.forEach((id) => {
          if (isMeta) handleSendToBack(id);
          else handleSendBackward(id);
        });
      }

      // Toggle Layers panel (docked preference on wide viewports, overlay on narrow)
      else if (e.key === 'l' || e.key === 'L') {
        if (layersDocked) setIsLayersOpen((prev) => !prev);
        else setIsLayersOverlayOpen((prev) => !prev);
      }

      // Selection Deletion
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedShapeIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        setSelectedShapeIds([]);
        setToolMode('select');
      } else if (e.key === 'v' || e.key === 'V') {
        setToolMode('select');
      } else if (e.key === 'c' || e.key === 'C') {
        setToolMode('place-cuboid');
      } else if (e.key === 'y' || e.key === 'Y') {
        setToolMode('place-cylinder');
      } else if (e.key === 'p' || e.key === 'P') {
        setToolMode('place-prism');
      } else if (e.key === '0') {
        handleFitToArtwork();
      } else if (e.key === '1') {
        handleResetZoom100();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedShapeIds,
    handleDeleteSelected,
    handleFitToArtwork,
    handleResetZoom100,
    handleUndo,
    handleRedo,
    handleDuplicate,
    handleCopy,
    handlePaste,
    handleNudge,
    handleBringForward,
    handleSendBackward,
    handleBringToFront,
    handleSendToBack,
    layersDocked,
  ]);

  // Opening the assistant auto-collapses the Layers panel unless the window is
  // wide enough to comfortably fit all three panels beside the canvas — the
  // canvas must stay the dominant element.
  const handleToggleChat = () => {
    const next = !isChatOpen;
    setIsChatOpen(next);
    if (next && effectiveWidth < 1536) setIsLayersOpen(false);
  };

  const layersPanelProps = {
    shapes,
    selectedShapeIds,
    onSelectShape: handleSelectShape,
    onMoveLayer: handleMoveLayer,
    onBringForward: handleBringForward,
    onSendBackward: handleSendBackward,
    onBringToFront: handleBringToFront,
    onSendToBack: handleSendToBack,
    onToggleVisibility: handleToggleVisibility,
    onToggleLock: handleToggleLock,
    onDeleteShape: handleDeleteShape,
  };

  const stylingPanelProps = {
    selectedShapes,
    onChangeColor: handleChangeColor,
    onChangeOpacity: handleChangeOpacity,
    onUpdateShape: handleUpdateShape,
    onToggleShadow: handleToggleShadow,
    onChangeShadow: handleChangeShadow,
    onChangeStrokeColor: handleChangeStrokeColor,
    onChangeStrokeWidth: handleChangeStrokeWidth,
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-[#ffffff] flex flex-col font-sans select-none overflow-hidden">
      <TopBar
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        isExporting={isExporting}
        hasShapes={shapes.length > 0}
        isChatOpen={isChatOpen}
        onToggleChat={handleToggleChat}
      />

      {/* Responsive workspace: panels dock on wide viewports and collapse to
          rails/overlays on narrow ones so the canvas always keeps its space. */}
      <div className="relative flex-1 flex overflow-hidden">
        {layersDocked ? (
          <LayersPanel
            {...layersPanelProps}
            isOpen={isLayersOpen}
            onToggleOpen={() => setIsLayersOpen(!isLayersOpen)}
          />
        ) : (
          <LayersPanel
            {...layersPanelProps}
            isOpen={false}
            onToggleOpen={() => setIsLayersOverlayOpen(true)}
          />
        )}

        {/* Narrow viewports: expanded Layers panel floats over the canvas
            instead of squeezing it */}
        {!layersDocked && isLayersOverlayOpen && (
          <div className="absolute left-0 top-0 bottom-0 z-40 shadow-xl">
            <LayersPanel
              {...layersPanelProps}
              isOpen={true}
              onToggleOpen={() => setIsLayersOverlayOpen(false)}
            />
          </div>
        )}

        <main className="relative flex-1 flex items-center justify-center bg-[#ffffff] overflow-hidden">
          {/* Empty Canvas Hint when no shapes exist */}
          {isHydrated && shapes.length === 0 && !toolMode.startsWith('place-') && (
            <EmptyCanvasHint
              onSetToolMode={setToolMode}
              onAddSampleStarter={handleAddSampleStarter}
            />
          )}

          {/* SVG Canvas */}
          <svg
          ref={svgRef}
          className={`w-full h-full max-w-full max-h-full ${
            toolMode.startsWith('place-')
              ? 'cursor-crosshair'
              : dragState?.type === 'pan-canvas'
              ? 'cursor-grabbing'
              : 'cursor-default'
          }`}
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          preserveAspectRatio="xMidYMid meet"
          xmlns="http://www.w3.org/2000/svg"
          onPointerDown={handleCanvasPointerDown}
        >
          {/* Background capture surface */}
          <rect width={viewBoxWidth} height={viewBoxHeight} fill="#ffffff" />

          {/* Per-shape Drop / Inner Shadow filter definitions */}
          {shapesWithShadow.length > 0 && (
            <defs>
              {shapesWithShadow.map((s) => (
                <filter key={`shadow-${s.id}`} id={`shadow-${s.id}`} x="-60%" y="-60%" width="220%" height="220%">
                  {s.dropShadow && (
                    <>
                      <feGaussianBlur in="SourceAlpha" stdDeviation={s.dropShadow.blur} result="drop-blur" />
                      <feOffset in="drop-blur" dx={s.dropShadow.offsetX} dy={s.dropShadow.offsetY} result="drop-offset" />
                      <feFlood floodColor={s.dropShadow.color} floodOpacity={s.dropShadow.opacity} result="drop-color" />
                      <feComposite in="drop-color" in2="drop-offset" operator="in" result="drop-layer" />
                    </>
                  )}
                  {s.innerShadow && (
                    <>
                      <feComponentTransfer in="SourceAlpha" result="inner-mask">
                        <feFuncA type="table" tableValues="1 0" />
                      </feComponentTransfer>
                      <feGaussianBlur in="inner-mask" stdDeviation={s.innerShadow.blur} result="inner-blur" />
                      <feOffset in="inner-blur" dx={s.innerShadow.offsetX} dy={s.innerShadow.offsetY} result="inner-offset" />
                      <feFlood floodColor={s.innerShadow.color} floodOpacity={s.innerShadow.opacity} result="inner-color" />
                      <feComposite in="inner-color" in2="inner-offset" operator="in" result="inner-clip" />
                      <feComposite in="inner-clip" in2="SourceAlpha" operator="in" result="inner-layer" />
                    </>
                  )}
                  <feMerge>
                    {s.dropShadow && <feMergeNode in="drop-layer" />}
                    <feMergeNode in="SourceGraphic" />
                    {s.innerShadow && <feMergeNode in="inner-layer" />}
                  </feMerge>
                </filter>
              ))}
            </defs>
          )}

          {/* Viewport Transform Group (Pan & Zoom) */}
          <g
            transform={`translate(${origin.x + pan.x}, ${origin.y + pan.y}) scale(${zoom}) translate(${-origin.x}, ${-origin.y})`}
          >
            {/* Ground Isometric Grid */}
            {showGrid && (
              <g className="isometric-grid" opacity={dragState ? '0.85' : '0.6'} style={{ transition: 'opacity 0.15s ease' }}>
                {gridLines.map((line) => (
                  <path
                    key={line.id}
                    d={line.d}
                    fill="none"
                    stroke="#e6e6e6"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                ))}
              </g>
            )}

            {/* Render Projected Shapes in Explicit Stacking Order */}
            <g className="isometric-shapes">
              {projectedShapes.map((shape) => {
                const isSelected = selectedShapeIds.includes(shape.id);
                const shapeOpacity = shape.shapeData?.opacity ?? 1;
                const hasShadow = shape.shapeData?.dropShadow || shape.shapeData?.innerShadow;
                const strokeColor = shape.shapeData?.strokeColor ?? DEFAULT_STROKE_COLOR;
                const strokeWidth = shape.shapeData?.strokeWidth ?? DEFAULT_STROKE_WIDTH;

                return (
                  <g
                    key={shape.id}
                    id={shape.id}
                    opacity={shapeOpacity}
                    filter={hasShadow ? `url(#shadow-${shape.id})` : undefined}
                    className="transition-opacity duration-150"
                    onPointerDown={(e) => handleShapePointerDown(e, shape.id)}
                    style={{ cursor: toolMode.startsWith('place-') ? 'crosshair' : 'move' }}
                  >
                    {/* Render Polygon Faces */}
                    {shape.faces.map((face) => (
                      <polygon
                        key={face.id}
                        points={face.pointsString}
                        fill={face.fillColor}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}

                    {/* Selection bounding highlight overlay — uses the unified
                        interaction accent so it never blends into dark fills or
                        the shape's own stroke */}
                    {isSelected && (
                      <g className="selection-highlight pointer-events-none">
                        {shape.faces.map((face) => (
                          <polygon
                            key={`highlight-${face.id}`}
                            points={face.pointsString}
                            fill="none"
                            stroke={SELECTION_ACCENT}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        ))}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Ghost Preview when in Place Mode */}
              {ghostProjectedShape && (
                <g className="ghost-shape opacity-60 pointer-events-none">
                  {ghostProjectedShape.faces.map((face) => (
                    <polygon
                      key={face.id}
                      points={face.pointsString}
                      fill={face.fillColor}
                      stroke="#000000"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      strokeLinejoin="round"
                    />
                  ))}
                </g>
              )}
            </g>

            {/* Marquee Selection Rectangle */}
            {marquee && (
              <rect
                x={Math.min(marquee.startX, marquee.currentX)}
                y={Math.min(marquee.startY, marquee.currentY)}
                width={Math.abs(marquee.currentX - marquee.startX)}
                height={Math.abs(marquee.currentY - marquee.startY)}
                fill="rgba(13, 153, 255, 0.06)"
                stroke={SELECTION_ACCENT}
                strokeWidth="1.2"
                strokeDasharray="3 3"
                className="pointer-events-none"
              />
            )}

            {/* Draggable Resize & Height Handles for Single Selected Shape */}
            {singleSelectedShape && singleSelectedShape.visible !== false && !singleSelectedShape.locked && (
              <ShapeHandles
                shape={singleSelectedShape}
                config={projectionConfig}
                onStartHandleDrag={handleStartHandleDrag}
              />
            )}
          </g>
          </svg>

          {/* Floating bottom toolbar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
            <CanvasToolbar
              toolMode={toolMode}
              onSetToolMode={setToolMode}
              selectedShapes={selectedShapes}
              onDeleteSelected={handleDeleteSelected}
              onFitToArtwork={handleFitToArtwork}
              onFitToSelection={handleFitToSelection}
              onResetZoom100={handleResetZoom100}
              hasSelection={selectedShapeIds.length > 0}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              zoomLevel={zoom}
              activeColor={activeColor}
              onChangeColor={handleChangeColor}
              showGrid={showGrid}
              onToggleGrid={() => setShowGrid(!showGrid)}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onClearCanvas={handleClearCanvas}
              hasShapes={shapes.length > 0}
            />
          </div>
        </main>

        {/* Properties: docked at >=768px; below that it floats over the canvas
            only while something is selected */}
        {propsDocked ? (
          <StylingPanel {...stylingPanelProps} />
        ) : (
          selectedShapes.length > 0 && (
            <div className="absolute right-0 top-0 bottom-0 z-30 shadow-xl">
              <StylingPanel {...stylingPanelProps} />
            </div>
          )
        )}

        {/* AI Assistant: docked at >=1280px; below that it slides over the canvas */}
        {chatDocked ? (
          <ChatPanel
            shapes={shapes}
            selectedShapeIds={selectedShapeIds}
            onExecuteAiActions={handleExecuteAiActions}
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
          />
        ) : (
          isChatOpen && (
            <div className="absolute right-0 top-0 bottom-0 z-40 shadow-2xl">
              <ChatPanel
                shapes={shapes}
                selectedShapeIds={selectedShapeIds}
                onExecuteAiActions={handleExecuteAiActions}
                isOpen={true}
                onClose={() => setIsChatOpen(false)}
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}
