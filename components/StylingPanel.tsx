'use client';

import React, { useMemo } from 'react';
import { Shape } from '@/lib/isometric/types';

interface StylingPanelProps {
  selectedShapes: Shape[];
  onChangeColor: (color: string) => void;
  onChangeOpacity: (opacity: number, isFinal: boolean) => void;
  onClose?: () => void;
}

// Authentic Figma color tokens from DESIGN.md
const PALETTE_SWATCHES = [
  { name: 'Lilac', hex: '#c5b0f4' },
  { name: 'Lime', hex: '#dceeb1' },
  { name: 'Cream', hex: '#f4ecd6' },
  { name: 'Mint', hex: '#c8e6cd' },
  { name: 'Pink', hex: '#efd4d4' },
  { name: 'Coral', hex: '#f3c9b6' },
  { name: 'Navy', hex: '#1f1d3d' },
  { name: 'Magenta', hex: '#ff3d8b' },
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#ffffff' },
];

export default function StylingPanel({
  selectedShapes,
  onChangeColor,
  onChangeOpacity,
  onClose,
}: StylingPanelProps) {
  // Determine if all selected shapes share the same color
  const activeColor = useMemo(() => {
    if (selectedShapes.length === 0) return null;
    const firstColor = selectedShapes[0].color;
    const allSame = selectedShapes.every((s) => s.color === firstColor);
    return allSame ? firstColor : null; // null represents indeterminate / mixed
  }, [selectedShapes]);

  // Determine average or shared opacity (0 to 1)
  const activeOpacity = useMemo(() => {
    if (selectedShapes.length === 0) return 100;
    const firstOpacity = selectedShapes[0].opacity ?? 1;
    const allSame = selectedShapes.every((s) => (s.opacity ?? 1) === firstOpacity);
    return allSame ? Math.round(firstOpacity * 100) : 100;
  }, [selectedShapes]);

  if (selectedShapes.length === 0) return null;

  return (
    <div className="absolute top-20 left-4 z-20 w-64 bg-[#ffffff] rounded-2xl border border-[#e6e6e6] shadow-md p-3.5 flex flex-col gap-3.5 animate-in fade-in slide-in-from-left-4 duration-200">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#f1f1f1] pb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono uppercase tracking-[0.54px] font-semibold text-[#000000]">
            Styling
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[#f7f7f5] text-[#000000]/70 font-medium border border-[#e6e6e6]">
            {selectedShapes.length === 1 ? selectedShapes[0].name : `${selectedShapes.length} Selected`}
          </span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            title="Close Styling Panel"
            className="p-1 text-[#000000]/60 hover:text-[#000000] rounded-full hover:bg-[#f7f7f5] transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {/* Color Swatch Grid */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60">
          <span>Palette Color</span>
          {activeColor ? (
            <span className="text-[10px] lowercase text-[#000000]">{activeColor}</span>
          ) : (
            <span className="text-[10px] italic text-[#000000]/40">Mixed</span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2 p-1.5 bg-[#f7f7f5] rounded-xl border border-[#e6e6e6]">
          {PALETTE_SWATCHES.map((swatch) => {
            const isSelected = activeColor?.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                onClick={() => onChangeColor(swatch.hex)}
                title={`${swatch.name} (${swatch.hex})`}
                style={{ backgroundColor: swatch.hex }}
                className={`w-7 h-7 rounded-lg transition-transform border border-[#e6e6e6] shadow-xs relative flex items-center justify-center ${
                  isSelected
                    ? 'ring-2 ring-[#000000] scale-105'
                    : 'hover:scale-105'
                }`}
              >
                {isSelected && (
                  <span
                    className={`text-xs font-bold ${
                      swatch.hex === '#000000' || swatch.hex === '#1f1d3d' ? 'text-white' : 'text-black'
                    }`}
                  >
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opacity Slider */}
      <div className="flex flex-col gap-1.5 pt-1">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60">
          <span>Opacity</span>
          <span className="text-[10px] text-[#000000] font-semibold">{activeOpacity}%</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="range"
            min="10"
            max="100"
            value={activeOpacity}
            onChange={(e) => onChangeOpacity(Number(e.target.value) / 100, false)}
            onPointerUp={(e) => onChangeOpacity(Number((e.target as HTMLInputElement).value) / 100, true)}
            className="flex-1 h-1.5 bg-[#e6e6e6] rounded-full appearance-none cursor-pointer accent-[#000000]"
          />
        </div>
      </div>

      {/* Quick shortcuts hint */}
      <div className="pt-2 border-t border-[#f1f1f1] text-[10px] font-mono uppercase tracking-[0.54px] text-[#000000]/40 flex items-center justify-between">
        <span>⌘D = Duplicate</span>
        <span>⌘C / ⌘V = Copy</span>
      </div>
    </div>
  );
}
