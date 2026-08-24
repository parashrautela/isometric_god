'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ToolMode, Shape } from '@/lib/isometric/types';

interface CanvasToolbarProps {
  toolMode: ToolMode;
  onSetToolMode: (mode: ToolMode) => void;
  selectedShapes: Shape[];
  onDeleteSelected: () => void;
  onFitToArtwork: () => void;
  onFitToSelection: () => void;
  onResetZoom100: () => void;
  hasSelection: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  zoomLevel: number;
  activeColor: string;
  onChangeColor: (color: string) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearCanvas: () => void;
  hasShapes: boolean;
}

// Figma color-block palette from DESIGN.md
const COLOR_PALETTE = [
  '#c5b0f4', // Block Lilac
  '#dceeb1', // Block Lime
  '#f4ecd6', // Block Cream
  '#c8e6cd', // Block Mint
  '#efd4d4', // Block Pink
  '#f3c9b6', // Block Coral
  '#1f1d3d', // Block Navy
  '#ff3d8b', // Accent Magenta
  '#000000', // Primary Black
];

const SHAPE_TOOLS: { mode: ToolMode; label: string; key: string; icon: React.ReactNode }[] = [
  {
    mode: 'place-cuboid',
    label: 'Cuboid',
    key: 'C',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <rect x="3" y="3" width="18" height="18" rx="1.5" />
      </svg>
    ),
  },
  {
    mode: 'place-cylinder',
    label: 'Cylinder',
    key: 'Y',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M3 5v14a9 3 0 0 0 18 0V5" />
      </svg>
    ),
  },
  {
    mode: 'place-prism',
    label: 'Prism',
    key: 'P',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <polygon points="12,2 22,20 2,20" />
      </svg>
    ),
  },
];

// Icon-only pill button matching Figma's dark toolbar chrome.
function ToolButton({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`flex items-center justify-center p-2 rounded-lg transition-colors disabled:opacity-30 ${
        active ? 'bg-[#0d99ff] text-white' : 'text-[#e6e6e6] hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-white/10 mx-1 shrink-0" />;
}

export default function CanvasToolbar({
  toolMode,
  onSetToolMode,
  selectedShapes,
  onDeleteSelected,
  onFitToArtwork,
  onFitToSelection,
  onResetZoom100,
  hasSelection,
  onZoomIn,
  onZoomOut,
  zoomLevel,
  activeColor,
  onChangeColor,
  showGrid,
  onToggleGrid,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearCanvas,
  hasShapes,
}: CanvasToolbarProps) {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const shapeMenuRef = useRef<HTMLDivElement | null>(null);
  const [lastShapeTool, setLastShapeTool] = useState<ToolMode>('place-cuboid');
  const [prevToolMode, setPrevToolMode] = useState(toolMode);

  // Fit menu state
  const [fitMenuOpen, setFitMenuOpen] = useState(false);
  const fitMenuRef = useRef<HTMLDivElement | null>(null);

  // Clear confirmation state
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (prevToolMode !== toolMode) {
    setPrevToolMode(toolMode);
    if (toolMode.startsWith('place-')) {
      setLastShapeTool(toolMode);
    }
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (shapeMenuRef.current && !shapeMenuRef.current.contains(e.target as Node)) {
        setShapeMenuOpen(false);
      }
      if (fitMenuRef.current && !fitMenuRef.current.contains(e.target as Node)) {
        setFitMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-dismiss clear confirmation after 3 seconds
  useEffect(() => {
    if (confirmingClear) {
      clearTimerRef.current = setTimeout(() => {
        setConfirmingClear(false);
      }, 3000);
      return () => {
        if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      };
    }
  }, [confirmingClear]);

  const handleClearClick = () => {
    if (confirmingClear) {
      // Second click — actually clear
      setConfirmingClear(false);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      onClearCanvas();
    } else {
      // First click — enter confirmation state
      setConfirmingClear(true);
    }
  };

  const activeShapeTool = SHAPE_TOOLS.find((t) => t.mode === lastShapeTool) ?? SHAPE_TOOLS[0];

  return (
    <div className="flex items-center gap-0.5 p-1.5 bg-[#252525] rounded-2xl shadow-lg flex-wrap justify-center">
      {/* Undo / Redo */}
      <ToolButton onClick={onUndo} disabled={!canUndo} title="Undo (Cmd/Ctrl+Z)">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
      </ToolButton>
      <ToolButton onClick={onRedo} disabled={!canRedo} title="Redo (Cmd/Ctrl+Shift+Z)">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
      </ToolButton>

      <Divider />

      {/* Select tool */}
      <ToolButton active={toolMode === 'select'} onClick={() => onSetToolMode('select')} title="Select & Move Tool (V)">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
        </svg>
      </ToolButton>

      {/* Shape tool group with dropdown */}
      <div className="relative flex items-center" ref={shapeMenuRef}>
        <button
          onClick={() => onSetToolMode(lastShapeTool)}
          title={`Place ${activeShapeTool.label} (${activeShapeTool.key})`}
          className={`flex items-center gap-0.5 pl-2 pr-1 py-2 rounded-lg transition-colors ${
            toolMode.startsWith('place-') ? 'bg-[#0d99ff] text-white' : 'text-[#e6e6e6] hover:bg-white/10'
          }`}
        >
          {activeShapeTool.icon}
          <span
            onClick={(e) => {
              e.stopPropagation();
              setShapeMenuOpen((o) => !o);
            }}
            className="pl-0.5"
          >
            <svg className="w-3 h-3 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </button>

        {shapeMenuOpen && (
          <div className="absolute bottom-full mb-2 left-0 w-40 bg-[#2c2c2c] rounded-xl shadow-lg border border-white/10 py-1.5 z-30 animate-in fade-in slide-in-from-bottom-1 duration-150">
            {SHAPE_TOOLS.map((tool) => (
              <button
                key={tool.mode}
                onClick={() => {
                  onSetToolMode(tool.mode);
                  setShapeMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-xs font-medium flex items-center gap-2.5 transition-colors ${
                  toolMode === tool.mode ? 'text-[#0d99ff]' : 'text-[#e6e6e6] hover:bg-white/10'
                }`}
              >
                {tool.icon}
                <span className="flex-1">{tool.label}</span>
                <span className="text-[10px] text-white/40 font-mono">{tool.key}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <Divider />

      {/* Active color palette */}
      <div className="flex items-center gap-1.5 px-1.5">
        {COLOR_PALETTE.map((color) => {
          const isCurrent = activeColor === color;
          return (
            <button
              key={color}
              onClick={() => onChangeColor(color)}
              title={`Color ${color}`}
              style={{ backgroundColor: color }}
              className={`w-4 h-4 rounded-full transition-transform border border-white/20 ${
                isCurrent ? 'scale-115 ring-2 ring-white shadow-[0_0_0_1px_#000000]' : 'hover:scale-105'
              }`}
            />
          );
        })}
      </div>

      <Divider />

      {/* Grid toggle */}
      <ToolButton active={showGrid} onClick={onToggleGrid} title="Toggle Isometric Grid">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
        </svg>
      </ToolButton>

      {/* Zoom */}
      <ToolButton onClick={onZoomOut} title="Zoom Out">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </ToolButton>
      <span className="text-xs font-medium text-[#e6e6e6] px-1 min-w-10 text-center tabular-nums">
        {Math.round(zoomLevel * 100)}%
      </span>
      <ToolButton onClick={onZoomIn} title="Zoom In">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </ToolButton>

      {/* Fit dropdown */}
      <div className="relative" ref={fitMenuRef}>
        <ToolButton
          onClick={() => setFitMenuOpen((o) => !o)}
          title="Fit & Zoom Options"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </ToolButton>

        {fitMenuOpen && (
          <div className="absolute bottom-full mb-2 right-0 w-48 bg-[#2c2c2c] rounded-xl shadow-lg border border-white/10 py-1.5 z-30 animate-in fade-in slide-in-from-bottom-1 duration-150">
            <button
              onClick={() => {
                onFitToArtwork();
                setFitMenuOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between text-[#e6e6e6] hover:bg-white/10 transition-colors"
            >
              <span>Fit Artwork</span>
              <span className="text-[10px] text-white/40 font-mono">0</span>
            </button>
            <button
              onClick={() => {
                onFitToSelection();
                setFitMenuOpen(false);
              }}
              disabled={!hasSelection}
              className="w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between text-[#e6e6e6] hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <span>Fit Selection</span>
            </button>
            <div className="w-full h-px bg-white/10 my-1" />
            <button
              onClick={() => {
                onResetZoom100();
                setFitMenuOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between text-[#e6e6e6] hover:bg-white/10 transition-colors"
            >
              <span>100%</span>
              <span className="text-[10px] text-white/40 font-mono">1</span>
            </button>
          </div>
        )}
      </div>

      {hasShapes && (
        <>
          <Divider />
          <button
            onClick={handleClearClick}
            title={confirmingClear ? 'Click again to confirm' : 'Clear all shapes from canvas'}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all ${
              confirmingClear
                ? 'bg-red-500/20 text-red-400 ring-1 ring-red-500/40 hover:bg-red-500/30'
                : 'text-[#e6e6e6]/70 hover:text-[#e6e6e6] hover:bg-white/10'
            }`}
          >
            {confirmingClear ? 'Confirm Clear?' : 'Clear Canvas'}
          </button>
        </>
      )}

      {selectedShapes.length > 0 && (
        <ToolButton
          onClick={onDeleteSelected}
          title={`Delete ${selectedShapes.length === 1 ? 'Shape' : 'Selected Shapes'} (Del/Backspace)`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </svg>
        </ToolButton>
      )}
    </div>
  );
}
