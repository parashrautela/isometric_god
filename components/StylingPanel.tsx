'use client';

import React, { useMemo, useState } from 'react';
import { Shape, ShadowStyle } from '@/lib/isometric/types';
import ColorPicker from './ColorPicker';

interface StylingPanelProps {
  selectedShapes: Shape[];
  onChangeColor: (color: string) => void;
  onChangeOpacity: (opacity: number, isFinal: boolean) => void;
  onUpdateShape: (id: string, updates: Partial<Shape>) => void;
  onToggleShadow: (kind: 'dropShadow' | 'innerShadow', enabled: boolean) => void;
  onChangeShadow: (kind: 'dropShadow' | 'innerShadow', updates: Partial<ShadowStyle>, isFinal: boolean) => void;
  onChangeStrokeColor: (color: string) => void;
  onChangeStrokeWidth: (width: number) => void;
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

function NumberField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(Math.round(value)));
  const [prevValue, setPrevValue] = useState(value);

  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(String(Math.round(value)));
  }

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isNaN(parsed)) {
      onCommit(parsed);
    } else {
      setDraft(String(Math.round(value)));
    }
  };

  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-mono uppercase tracking-[0.54px] text-[#595959]">{label}</span>
      <input
        type="number"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
        className="w-full px-2 py-1.5 text-xs font-mono bg-[#f7f7f5] border border-[#e6e6e6] rounded-md text-[#000000] focus:outline-none focus:border-[#000000] transition-colors"
      />
    </label>
  );
}

function ShadowSection({
  label,
  shadow,
  onToggle,
  onChange,
}: {
  label: string;
  shadow: ShadowStyle | null | undefined;
  onToggle: (enabled: boolean) => void;
  onChange: (updates: Partial<ShadowStyle>, isFinal: boolean) => void;
}) {
  const enabled = !!shadow;

  return (
    <div className="flex flex-col gap-1.5 pt-1 border-t border-[#f1f1f1]">
      <div className="flex items-center justify-between pt-3">
        <span className="text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60">{label}</span>
        <button
          onClick={() => onToggle(!enabled)}
          role="switch"
          aria-checked={enabled}
          className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ${enabled ? 'bg-[#000000]' : 'bg-[#e6e6e6]'}`}
        >
          <span
            className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-[17px]' : 'translate-x-0.5'}`}
          />
        </button>
      </div>

      {enabled && shadow && (
        <div className="flex flex-col gap-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Blur" value={shadow.blur} onCommit={(v) => onChange({ blur: Math.max(0, v) }, true)} />
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.54px] text-[#595959]">Color</span>
              <div className="flex items-center gap-1.5 px-2 py-1 bg-[#f7f7f5] border border-[#e6e6e6] rounded-md">
                <input
                  type="color"
                  value={shadow.color}
                  onChange={(e) => onChange({ color: e.target.value }, true)}
                  className="w-4 h-4 rounded border-none cursor-pointer bg-transparent p-0"
                />
                <span className="text-[10px] font-mono lowercase text-[#000000]">{shadow.color}</span>
              </div>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Offset X" value={shadow.offsetX} onCommit={(v) => onChange({ offsetX: v }, true)} />
            <NumberField label="Offset Y" value={shadow.offsetY} onCommit={(v) => onChange({ offsetY: v }, true)} />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60">
            <span>Opacity</span>
            <span className="text-[10px] text-[#000000] font-semibold">{Math.round(shadow.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(shadow.opacity * 100)}
            onChange={(e) => onChange({ opacity: Number(e.target.value) / 100 }, false)}
            onPointerUp={(e) => onChange({ opacity: Number((e.target as HTMLInputElement).value) / 100 }, true)}
            className="flex-1 h-1.5 bg-[#e6e6e6] rounded-full appearance-none cursor-pointer accent-[#000000]"
          />
        </div>
      )}
    </div>
  );
}

function ColorField({
  label,
  hex,
  opacityPercent,
  onChangeColor,
  onChangeOpacity,
}: {
  label: string;
  hex: string | null; // null = mixed across selection
  opacityPercent?: number; // omit to hide the opacity readout/control
  onChangeColor: (hex: string) => void;
  onChangeOpacity?: (opacity: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1.5 pt-1 border-t border-[#f1f1f1] relative">
      <div className="flex items-center justify-between pt-3">
        <span className="text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60">{label}</span>
        {hex ? (
          <span className="text-[10px] lowercase text-[#000000]">#{hex}</span>
        ) : (
          <span className="text-[10px] italic text-[#666666]">Mixed</span>
        )}
      </div>

      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-2 py-1.5 bg-[#f7f7f5] border border-[#e6e6e6] rounded-md hover:bg-[#eeeeee] transition-colors"
      >
        <span
          className="w-5 h-5 rounded border border-[#e6e6e6] shrink-0"
          style={hex ? { backgroundColor: `#${hex}` } : { background: 'repeating-conic-gradient(#e6e6e6 0% 25%, #ffffff 0% 50%) 50% / 8px 8px' }}
        />
        <span className="text-xs font-mono text-[#000000] flex-1 text-left">{hex ? `#${hex}` : 'Mixed'}</span>
        {opacityPercent !== undefined && (
          <span className="text-[10px] font-mono text-[#595959]">{Math.round(opacityPercent)}%</span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30">
          <ColorPicker
            hex={hex ?? PALETTE_SWATCHES[0].hex}
            opacity={opacityPercent !== undefined ? opacityPercent / 100 : undefined}
            onChange={onChangeColor}
            onChangeOpacity={onChangeOpacity}
            swatches={PALETTE_SWATCHES}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

export default function StylingPanel({
  selectedShapes,
  onChangeColor,
  onChangeOpacity,
  onUpdateShape,
  onToggleShadow,
  onChangeShadow,
  onChangeStrokeColor,
  onChangeStrokeWidth,
}: StylingPanelProps) {
  const activeColor = useMemo(() => {
    if (selectedShapes.length === 0) return null;
    const firstColor = selectedShapes[0].color;
    const allSame = selectedShapes.every((s) => s.color === firstColor);
    return allSame ? firstColor : null; // null represents indeterminate / mixed
  }, [selectedShapes]);

  const activeOpacity = useMemo(() => {
    if (selectedShapes.length === 0) return 100;
    const firstOpacity = selectedShapes[0].opacity ?? 1;
    const allSame = selectedShapes.every((s) => (s.opacity ?? 1) === firstOpacity);
    return allSame ? Math.round(firstOpacity * 100) : 100;
  }, [selectedShapes]);

  const activeStrokeColor = useMemo(() => {
    if (selectedShapes.length === 0) return null;
    const firstColor = (selectedShapes[0].strokeColor ?? '#000000').replace('#', '').toLowerCase();
    const allSame = selectedShapes.every(
      (s) => (s.strokeColor ?? '#000000').replace('#', '').toLowerCase() === firstColor
    );
    return allSame ? firstColor : null;
  }, [selectedShapes]);

  const activeStrokeWidth = useMemo(() => {
    if (selectedShapes.length === 0) return 1;
    const firstWidth = selectedShapes[0].strokeWidth ?? 1;
    const allSame = selectedShapes.every((s) => (s.strokeWidth ?? 1) === firstWidth);
    return allSame ? firstWidth : 1;
  }, [selectedShapes]);

  const single = selectedShapes.length === 1 ? selectedShapes[0] : null;
  const [nameDraft, setNameDraft] = useState(single?.name ?? '');
  const [prevNameId, setPrevNameId] = useState(single?.id);
  const [prevName, setPrevName] = useState(single?.name);

  if (prevNameId !== single?.id || prevName !== single?.name) {
    setPrevNameId(single?.id);
    setPrevName(single?.name);
    setNameDraft(single?.name ?? '');
  }

  return (
    <aside className="h-full w-72 shrink-0 bg-[#ffffff] border-l border-[#e6e6e6] flex flex-col overflow-y-auto">
      <div className="p-3.5 border-b border-[#e6e6e6] bg-[#f7f7f5]">
        <span className="text-xs font-mono uppercase tracking-[0.54px] font-semibold text-[#000000]">
          Properties
        </span>
      </div>

      {selectedShapes.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <span className="text-xs font-mono uppercase tracking-[0.54px] text-[#666666]">
            Select a shape to edit properties
          </span>
        </div>
      ) : (
        <div className="p-3.5 flex flex-col gap-4">
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-[0.54px] text-[#595959]">Name</span>
            {single ? (
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => {
                  if (nameDraft.trim() && nameDraft !== single.name) {
                    onUpdateShape(single.id, { name: nameDraft.trim() });
                  } else {
                    setNameDraft(single.name);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-[#f7f7f5] border border-[#e6e6e6] rounded-md text-[#000000] focus:outline-none focus:border-[#000000] transition-colors"
              />
            ) : (
              <div className="w-full px-2.5 py-1.5 text-xs italic bg-[#f7f7f5] border border-[#e6e6e6] rounded-md text-[#666666]">
                {selectedShapes.length} Selected
              </div>
            )}
          </div>

          {/* Transform */}
          {single && (
            <div className="flex flex-col gap-1.5 pt-1 border-t border-[#f1f1f1]">
              <span className="text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60 pt-3">Transform</span>
              <div className="grid grid-cols-3 gap-2">
                <NumberField label="X" value={single.position.x} onCommit={(v) => onUpdateShape(single.id, { position: { ...single.position, x: v } })} />
                <NumberField label="Y" value={single.position.y} onCommit={(v) => onUpdateShape(single.id, { position: { ...single.position, y: v } })} />
                <NumberField label="Z" value={single.position.z} onCommit={(v) => onUpdateShape(single.id, { position: { ...single.position, z: v } })} />
              </div>
            </div>
          )}

          {/* Size */}
          {single && (
            <div className="flex flex-col gap-1.5 pt-1 border-t border-[#f1f1f1]">
              <span className="text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60 pt-3">Size</span>
              <div className="grid grid-cols-3 gap-2">
                {single.type === 'cylinder' ? (
                  <NumberField label="Radius" value={single.radius} onCommit={(v) => onUpdateShape(single.id, { radius: Math.max(15, v) })} />
                ) : (
                  <>
                    <NumberField label="Width" value={single.width} onCommit={(v) => onUpdateShape(single.id, { width: Math.max(20, v) })} />
                    <NumberField label="Depth" value={single.depth} onCommit={(v) => onUpdateShape(single.id, { depth: Math.max(20, v) })} />
                  </>
                )}
                <NumberField label="Height" value={single.height} onCommit={(v) => onUpdateShape(single.id, { height: Math.max(10, v) })} />
              </div>
            </div>
          )}

          {/* Fill */}
          <ColorField
            label="Fill"
            hex={activeColor ? activeColor.replace('#', '').toLowerCase() : null}
            opacityPercent={activeOpacity}
            onChangeColor={(hex) => onChangeColor(`#${hex.toLowerCase()}`)}
            onChangeOpacity={(opacity) => onChangeOpacity(opacity, true)}
          />

          {/* Stroke */}
          <div className="flex flex-col gap-1.5">
            <ColorField
              label="Stroke"
              hex={activeStrokeColor}
              onChangeColor={(hex) => onChangeStrokeColor(`#${hex.toLowerCase()}`)}
            />
            <NumberField label="Weight" value={activeStrokeWidth} onCommit={(v) => onChangeStrokeWidth(Math.max(0, v))} />
          </div>

          {/* Shadows */}
          <ShadowSection
            label="Drop Shadow"
            shadow={selectedShapes[0].dropShadow}
            onToggle={(enabled) => onToggleShadow('dropShadow', enabled)}
            onChange={(updates, isFinal) => onChangeShadow('dropShadow', updates, isFinal)}
          />
          <ShadowSection
            label="Inner Shadow"
            shadow={selectedShapes[0].innerShadow}
            onToggle={(enabled) => onToggleShadow('innerShadow', enabled)}
            onChange={(updates, isFinal) => onChangeShadow('innerShadow', updates, isFinal)}
          />

          <div className="pt-3 border-t border-[#f1f1f1] text-[10px] font-mono uppercase tracking-[0.54px] text-[#666666] flex items-center justify-between">
            <span>⌘D Duplicate</span>
            <span>⌘C / ⌘V Copy</span>
          </div>
        </div>
      )}
    </aside>
  );
}
