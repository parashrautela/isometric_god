'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HSB, hexToHsb, hsbToHex, contrastRatio, clamp } from '@/lib/isometric/color';

interface ColorPickerProps {
  hex: string; // current color, with or without leading '#'
  opacity?: number; // 0 to 1 — omit to hide the opacity row entirely
  onChange: (hex: string) => void; // live updates while dragging/typing
  onChangeOpacity?: (opacity: number) => void;
  swatches: { name: string; hex: string }[];
  onClose: () => void;
}

// Minimal ambient type for the native EyeDropper API (Chrome-only, not yet in lib.dom.d.ts)
declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export default function ColorPicker({ hex, opacity, onChange, onChangeOpacity, swatches, onClose }: ColorPickerProps) {
  const cleanHex = hex.replace('#', '').toUpperCase();
  const [hsb, setHsb] = useState<HSB>(() => hexToHsb(cleanHex));
  const [hexDraft, setHexDraft] = useState(cleanHex);
  const [opacityDraft, setOpacityDraft] = useState(String(Math.round((opacity ?? 1) * 100)));

  const [prevCleanHex, setPrevCleanHex] = useState(cleanHex);
  if (prevCleanHex !== cleanHex) {
    setPrevCleanHex(cleanHex);
    if (cleanHex.toUpperCase() !== hsbToHex(hsb)) {
      setHsb(hexToHsb(cleanHex));
      setHexDraft(cleanHex);
    }
  }

  const [prevOpacity, setPrevOpacity] = useState(opacity);
  if (prevOpacity !== opacity) {
    setPrevOpacity(opacity);
    setOpacityDraft(String(Math.round((opacity ?? 1) * 100)));
  }

  const squareRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const applyHsb = (next: HSB) => {
    setHsb(next);
    const nextHex = hsbToHex(next);
    setHexDraft(nextHex);
    onChange(nextHex);
  };

  const handleSquarePointer = (clientX: number, clientY: number) => {
    const el = squareRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const b = clamp(100 - ((clientY - rect.top) / rect.height) * 100, 0, 100);
    applyHsb({ ...hsb, s, b });
  };

  const handleHuePointer = (clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 360);
    applyHsb({ ...hsb, h });
  };

  const handleSquarePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    handleSquarePointer(e.clientX, e.clientY);
    const onMove = (moveEvt: PointerEvent) => handleSquarePointer(moveEvt.clientX, moveEvt.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleHuePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    handleHuePointer(e.clientX);
    const onMove = (moveEvt: PointerEvent) => handleHuePointer(moveEvt.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const commitHexDraft = () => {
    const trimmed = hexDraft.replace('#', '').trim();
    if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(trimmed)) {
      const normalized = trimmed.toUpperCase();
      setHsb(hexToHsb(normalized));
      setHexDraft(normalized);
      onChange(normalized);
    } else {
      setHexDraft(cleanHex);
    }
  };

  const commitOpacityDraft = () => {
    const parsed = Number(opacityDraft);
    if (!Number.isNaN(parsed) && onChangeOpacity) {
      onChangeOpacity(clamp(parsed, 0, 100) / 100);
    } else {
      setOpacityDraft(String(Math.round((opacity ?? 1) * 100)));
    }
  };

  const ratio = useMemo(() => contrastRatio(hexDraft, 'FFFFFF'), [hexDraft]);
  const ratioLabel = `${ratio.toFixed(2)} : 1`;
  const passesAA = ratio >= 4.5;

  const handleEyedropper = async () => {
    if (!window.EyeDropper) return;
    try {
      const dropper = new window.EyeDropper();
      const result = await dropper.open();
      const picked = result.sRGBHex.replace('#', '').toUpperCase();
      setHsb(hexToHsb(picked));
      setHexDraft(picked);
      onChange(picked);
    } catch {
      // User cancelled the eyedropper — no-op.
    }
  };

  const hueRgbStops = 'red, yellow, lime, cyan, blue, magenta, red';
  const currentPureHueHex = hsbToHex({ h: hsb.h, s: 100, b: 100 });

  return (
    <div
      ref={panelRef}
      className="w-full bg-[#ffffff] border border-[#e6e6e6] rounded-xl shadow-md p-3 flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Contrast ratio readout, Figma-style */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className="w-4 h-4 rounded-full border border-[#e6e6e6] shrink-0"
            style={{
              background: `linear-gradient(135deg, #${hexDraft} 50%, #ffffff 50%)`,
            }}
          />
          <span className="text-[11px] font-mono text-[#000000]">{ratioLabel}</span>
        </div>
        {passesAA ? (
          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#1ea64a]/10 text-[#1ea64a] flex items-center gap-1">
            <span>✓</span>AA
          </span>
        ) : (
          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#ff3d8b]/10 text-[#ff3d8b]">
            Low contrast
          </span>
        )}
      </div>

      {/* Saturation / Brightness square */}
      <div
        ref={squareRef}
        onPointerDown={handleSquarePointerDown}
        className="relative w-full aspect-[4/3] rounded-lg cursor-crosshair select-none touch-none"
        style={{
          backgroundColor: `#${currentPureHueHex}`,
          backgroundImage:
            'linear-gradient(to top, #000000, rgba(0,0,0,0)), linear-gradient(to right, #ffffff, rgba(255,255,255,0))',
        }}
      >
        <div
          className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ left: `${hsb.s}%`, top: `${100 - hsb.b}%`, backgroundColor: `#${hexDraft}` }}
        />
      </div>

      {/* Hue slider */}
      <div className="flex items-center gap-2">
        <div
          ref={hueRef}
          onPointerDown={handleHuePointerDown}
          className="relative flex-1 h-3 rounded-full cursor-pointer select-none touch-none"
          style={{ background: `linear-gradient(to right, ${hueRgbStops})` }}
        >
          <div
            className="absolute top-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${(hsb.h / 360) * 100}%`, backgroundColor: `#${currentPureHueHex}` }}
          />
        </div>
        <button
          onClick={handleEyedropper}
          disabled={!window.EyeDropper}
          title={window.EyeDropper ? 'Pick a color from the screen' : 'Eyedropper not supported in this browser'}
          className="p-1.5 rounded-md text-[#000000] bg-[#f7f7f5] border border-[#e6e6e6] hover:bg-[#e6e6e6] transition-all disabled:opacity-30 disabled:hover:bg-[#f7f7f5]"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m2 22 1-4 9.5-9.5" />
            <path d="M17 2a2.83 2.83 0 1 1 4 4L11.5 15.5 8 17l1.5-3.5Z" />
          </svg>
        </button>
      </div>

      {/* Hex + Opacity inputs */}
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-2 flex items-center gap-1.5 px-2 py-1.5 bg-[#f7f7f5] border border-[#e6e6e6] rounded-md">
          <span className="text-[10px] font-mono text-[#595959]">#</span>
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => setHexDraft(e.target.value.toUpperCase())}
            onBlur={commitHexDraft}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-full bg-transparent text-xs font-mono text-[#000000] focus:outline-none uppercase"
          />
        </label>
        <label className="flex items-center gap-1 px-2 py-1.5 bg-[#f7f7f5] border border-[#e6e6e6] rounded-md">
          <input
            type="text"
            value={opacityDraft}
            onChange={(e) => setOpacityDraft(e.target.value)}
            onBlur={commitOpacityDraft}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            disabled={!onChangeOpacity}
            className="w-full bg-transparent text-xs font-mono text-[#000000] focus:outline-none disabled:opacity-40"
          />
          <span className="text-[10px] font-mono text-[#595959]">%</span>
        </label>
      </div>

      {/* Swatches */}
      <div className="grid grid-cols-6 gap-1.5 pt-1 border-t border-[#f1f1f1]">
        {swatches.map((swatch) => {
          const isActive = swatch.hex.replace('#', '').toUpperCase() === hexDraft;
          return (
            <button
              key={swatch.hex}
              onClick={() => {
                const next = swatch.hex.replace('#', '').toUpperCase();
                setHsb(hexToHsb(next));
                setHexDraft(next);
                onChange(next);
              }}
              title={`${swatch.name} (${swatch.hex})`}
              style={{ backgroundColor: swatch.hex }}
              className={`aspect-square rounded-md border border-[#e6e6e6] transition-transform relative ${
                isActive ? 'scale-105 ring-2 ring-white shadow-[0_0_0_1px_#000000]' : 'hover:scale-105'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
