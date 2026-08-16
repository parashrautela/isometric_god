'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToolMode, Shape } from '@/lib/isometric/types';

interface CanvasToolbarProps {
  toolMode: ToolMode;
  onSetToolMode: (mode: ToolMode) => void;
  selectedShapes: Shape[];
  onDeleteSelected: () => void;
  onResetView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  zoomLevel: number;
  activeColor: string;
  onChangeColor: (color: string) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  isExporting?: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearCanvas: () => void;
  hasShapes: boolean;
  isLayersOpen: boolean;
  onToggleLayers: () => void;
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

export default function CanvasToolbar({
  toolMode,
  onSetToolMode,
  selectedShapes,
  onDeleteSelected,
  onResetView,
  onZoomIn,
  onZoomOut,
  zoomLevel,
  activeColor,
  onChangeColor,
  showGrid,
  onToggleGrid,
  onExportSvg,
  onExportPng,
  isExporting = false,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearCanvas,
  hasShapes,
  isLayersOpen,
  onToggleLayers,
}: CanvasToolbarProps) {
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Close export dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2.5 p-2 bg-[#ffffff] rounded-full border border-[#e6e6e6] shadow-sm transition-all">
      {/* Brand & Shape Tool Selector */}
      <div className="flex items-center gap-2">
        {/* Brand Icon */}
        <div className="w-8 h-8 rounded-full bg-[#000000] flex items-center justify-center text-white shrink-0">
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>

        {/* Undo / Redo Buttons */}
        <div className="flex items-center bg-[#f7f7f5] rounded-full p-0.5 border border-[#e6e6e6]">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Cmd/Ctrl+Z)"
            className="p-1.5 text-[#000000] hover:bg-[#ffffff] rounded-full disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Cmd/Ctrl+Shift+Z)"
            className="p-1.5 text-[#000000] hover:bg-[#ffffff] rounded-full disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>
        </div>

        {/* Shape Tool Mode Switcher */}
        <div className="flex items-center bg-[#f7f7f5] rounded-full p-0.5 border border-[#e6e6e6]">
          <button
            onClick={() => onSetToolMode('select')}
            title="Select & Move Tool (V)"
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              toolMode === 'select'
                ? 'bg-[#000000] text-[#ffffff] shadow-xs'
                : 'text-[#000000] hover:bg-[#ffffff]'
            }`}
          >
            Select
          </button>
          <button
            onClick={() => onSetToolMode('place-cuboid')}
            title="Place Cuboid (C)"
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
              toolMode === 'place-cuboid'
                ? 'bg-[#000000] text-[#ffffff] shadow-xs'
                : 'text-[#000000] hover:bg-[#ffffff]'
            }`}
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
            <span>Cuboid</span>
          </button>
          <button
            onClick={() => onSetToolMode('place-cylinder')}
            title="Place Cylinder (Y)"
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
              toolMode === 'place-cylinder'
                ? 'bg-[#000000] text-[#ffffff] shadow-xs'
                : 'text-[#000000] hover:bg-[#ffffff]'
            }`}
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <ellipse cx="12" cy="5" rx="9" ry="3" />
            </svg>
            <span>Cylinder</span>
          </button>
          <button
            onClick={() => onSetToolMode('place-prism')}
            title="Place Prism (P)"
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
              toolMode === 'place-prism'
                ? 'bg-[#000000] text-[#ffffff] shadow-xs'
                : 'text-[#000000] hover:bg-[#ffffff]'
            }`}
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polygon points="12,2 22,20 2,20" />
            </svg>
            <span>Prism</span>
          </button>
        </div>

        {/* Clear Canvas */}
        {hasShapes && (
          <button
            onClick={onClearCanvas}
            title="Clear all shapes from canvas"
            className="px-3 py-1 text-xs font-medium text-[#000000]/70 hover:text-[#000000] bg-[#f7f7f5] hover:bg-[#e6e6e6] rounded-full border border-[#e6e6e6] transition-all"
          >
            Clear
          </button>
        )}
      </div>

      {/* Center/Right controls: Color Palette, Selection actions, Export */}
      <div className="flex items-center gap-2">
        {/* Color Palette Selector (Applies to all selected or sets active color) */}
        <div className="flex items-center gap-1 bg-[#f7f7f5] p-1 rounded-full border border-[#e6e6e6]">
          {COLOR_PALETTE.map((color) => {
            const isCurrent = activeColor === color;
            return (
              <button
                key={color}
                onClick={() => onChangeColor(color)}
                title={`Color ${color}`}
                style={{ backgroundColor: color }}
                className={`w-4.5 h-4.5 rounded-full transition-transform border border-[#e6e6e6] ${
                  isCurrent ? 'scale-115 ring-2 ring-[#000000]' : 'hover:scale-105'
                }`}
              />
            );
          })}
        </div>

        {/* Selected Shape info & Delete button */}
        {selectedShapes.length > 0 && (
          <div className="flex items-center gap-2 pl-1 border-l border-[#e6e6e6]">
            <span className="text-xs font-mono tracking-tight text-[#000000]">
              {selectedShapes.length === 1
                ? selectedShapes[0].name
                : `${selectedShapes.length} Selected`}
            </span>
            <button
              onClick={onDeleteSelected}
              title={`Delete ${selectedShapes.length === 1 ? 'Shape' : 'Selected Shapes'} (Del/Backspace)`}
              className="p-1.5 rounded-full text-[#000000] hover:bg-[#000000] hover:text-[#ffffff] bg-[#f7f7f5] border border-[#e6e6e6] transition-all"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </button>
          </div>
        )}

        {/* Grid toggle */}
        <button
          onClick={onToggleGrid}
          title="Toggle Isometric Grid"
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
            showGrid
              ? 'bg-[#000000] text-[#ffffff] border-[#000000]'
              : 'bg-[#f7f7f5] text-[#000000] border-[#e6e6e6] hover:bg-[#e6e6e6]'
          }`}
        >
          Grid {showGrid ? 'On' : 'Off'}
        </button>

        {/* Zoom controls */}
        <div className="flex items-center bg-[#f7f7f5] rounded-full border border-[#e6e6e6] p-0.5">
          <button
            onClick={onZoomOut}
            title="Zoom Out"
            className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span className="text-xs font-mono font-medium text-[#000000] px-1.5 min-w-8 text-center text-[11px]">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={onZoomIn}
            title="Zoom In"
            className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>

        {/* Reset View */}
        <button
          onClick={onResetView}
          title="Reset Pan and Zoom (0)"
          className="p-1.5 rounded-full text-[#000000] bg-[#f7f7f5] border border-[#e6e6e6] hover:bg-[#e6e6e6] transition-all"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        {/* Layers Panel Toggle */}
        <button
          onClick={onToggleLayers}
          title="Toggle Layers Panel (L)"
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
            isLayersOpen
              ? 'bg-[#000000] text-[#ffffff] border-[#000000]'
              : 'bg-[#f7f7f5] text-[#000000] border-[#e6e6e6] hover:bg-[#e6e6e6]'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
          <span className="hidden sm:inline font-mono uppercase tracking-[0.54px] text-[11px]">Layers</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
            disabled={isExporting || !hasShapes}
            className="flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium bg-[#000000] text-[#ffffff] hover:bg-[#171717] transition-all disabled:opacity-30"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
            <svg className="w-3 h-3 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {exportDropdownOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-[#ffffff] rounded-2xl shadow-lg border border-[#e6e6e6] py-1.5 z-30 animate-in fade-in slide-in-from-top-1 duration-150">
              <button
                onClick={() => {
                  setExportDropdownOpen(false);
                  onExportSvg();
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#000000] hover:bg-[#f7f7f5] flex items-center gap-2 transition-colors"
              >
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f7f7f5] border border-[#e6e6e6] text-[#000000]">
                  SVG
                </span>
                <span>Vector SVG File</span>
              </button>
              <button
                onClick={() => {
                  setExportDropdownOpen(false);
                  onExportPng();
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#000000] hover:bg-[#f7f7f5] flex items-center gap-2 transition-colors"
              >
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f7f7f5] border border-[#e6e6e6] text-[#000000]">
                  PNG
                </span>
                <span>High-Res Image (2x)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
