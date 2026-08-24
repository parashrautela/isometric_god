'use client';

import React, { useState } from 'react';
import { Shape } from '@/lib/isometric/types';

interface LayersPanelProps {
  shapes: Shape[];
  selectedShapeIds: string[];
  onSelectShape: (id: string, isShift: boolean) => void;
  onMoveLayer: (fromIndex: number, toIndex: number) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDeleteShape: (id: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export default function LayersPanel({
  shapes,
  selectedShapeIds,
  onSelectShape,
  onMoveLayer,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onToggleVisibility,
  onToggleLock,
  onDeleteShape,
  isOpen,
  onToggleOpen,
}: LayersPanelProps) {
  const [draggedShapeIndex, setDraggedShapeIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // In Figma, the top-most shape on canvas is listed at the top of the panel.
  // In our array, index 0 is bottom/back, index (length - 1) is top/front.
  const displayShapes = [...shapes].reverse();
  const primarySelectedId = selectedShapeIds.length > 0 ? selectedShapeIds[0] : null;

  const handleDragStart = (e: React.DragEvent, displayIndex: number) => {
    const arrayIndex = shapes.length - 1 - displayIndex;
    setDraggedShapeIndex(arrayIndex);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(arrayIndex));
  };

  const handleDragOver = (e: React.DragEvent, displayIndex: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const arrayIndex = shapes.length - 1 - displayIndex;
    if (dragOverIndex !== arrayIndex) {
      setDragOverIndex(arrayIndex);
    }
  };

  const handleDrop = (e: React.DragEvent, displayIndex: number) => {
    e.preventDefault();
    const targetArrayIndex = shapes.length - 1 - displayIndex;
    if (draggedShapeIndex !== null && draggedShapeIndex !== targetArrayIndex) {
      onMoveLayer(draggedShapeIndex, targetArrayIndex);
    }
    setDraggedShapeIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedShapeIndex(null);
    setDragOverIndex(null);
  };

  if (!isOpen) {
    return (
      <aside className="h-full w-12 shrink-0 bg-[#ffffff] border-r border-[#e6e6e6] flex flex-col items-center pt-3">
        <button
          onClick={onToggleOpen}
          title="Open Layers Panel (L)"
          className="p-2 rounded-full text-[#000000] hover:bg-[#f7f7f5] transition-all"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="2">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </button>
      </aside>
    );
  }

  return (
    <aside className="h-full w-64 shrink-0 bg-[#ffffff] border-r border-[#e6e6e6] flex flex-col overflow-hidden">
      {/* Panel Header */}
      <div className="p-3.5 border-b border-[#e6e6e6] flex items-center justify-between bg-[#f7f7f5]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#000000]">
            Layers
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[#e6e6e6] text-[#000000] font-medium">
            {shapes.length}
          </span>
          {selectedShapeIds.length > 1 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[#000000] text-[#ffffff] font-semibold">
              {selectedShapeIds.length} sel
            </span>
          )}
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-1">
          {/* Z-order action shortcuts when shapes are selected */}
          {primarySelectedId && (
            <div className="flex items-center bg-[#e6e6e6] p-0.5 rounded-full mr-1">
              <button
                onClick={() => selectedShapeIds.forEach((id) => onBringForward(id))}
                title="Bring Forward (])"
                className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </button>
              <button
                onClick={() => selectedShapeIds.forEach((id) => onSendBackward(id))}
                title="Send Backward ([)"
                className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <button
                onClick={() => selectedShapeIds.forEach((id) => onBringToFront(id))}
                title="Bring to Front (Cmd/Ctrl+])"
                className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="19" x2="12" y2="5" />
                  <polyline points="5 12 12 5 19 12" />
                </svg>
              </button>
              <button
                onClick={() => selectedShapeIds.forEach((id) => onSendToBack(id))}
                title="Send to Back (Cmd/Ctrl+[)"
                className="p-1 text-[#000000] hover:bg-[#ffffff] rounded-full transition-all"
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <polyline points="19 12 12 19 5 12" />
                </svg>
              </button>
            </div>
          )}

          {/* Close Panel Button */}
          <button
            onClick={onToggleOpen}
            title="Collapse Layers Panel (L)"
            className="p-1 text-[#000000] rounded-full hover:bg-[#e6e6e6] transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Layers List (Topmost shape first) */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-[#f1f1f1]">
        {displayShapes.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#666666]">
            No shapes on canvas
          </div>
        ) : (
          displayShapes.map((shape, displayIndex) => {
            const arrayIndex = shapes.length - 1 - displayIndex;
            const isSelected = selectedShapeIds.includes(shape.id);
            const isDragOver = dragOverIndex === arrayIndex;
            const isHidden = shape.visible === false;
            const isLocked = shape.locked === true;

            return (
              <div
                key={shape.id}
                draggable
                onDragStart={(e) => handleDragStart(e, displayIndex)}
                onDragOver={(e) => handleDragOver(e, displayIndex)}
                onDrop={(e) => handleDrop(e, displayIndex)}
                onDragEnd={handleDragEnd}
                onClick={(e) => onSelectShape(shape.id, e.shiftKey || e.metaKey || e.ctrlKey)}
                className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-[#000000] text-[#ffffff] font-medium shadow-xs'
                    : isDragOver
                    ? 'bg-[#f7f7f5] border-t-2 border-[#000000]'
                    : 'hover:bg-[#f7f7f5] text-[#000000]'
                } ${isHidden ? 'opacity-40' : ''}`}
              >
                {/* Left: Drag Handle, Swatch & Icon, Name */}
                <div className="flex items-center gap-2 min-w-0">
                  {/* Reorder drag dots */}
                  <span
                    className={`cursor-grab text-[10px] shrink-0 ${
                      isSelected ? 'text-white/60' : 'text-[#999999] group-hover:text-[#000000]/70'
                    }`}
                  >
                    ⋮⋮
                  </span>

                  {/* Shape Type Icon with color background dot */}
                  <div
                    className="w-5 h-5 rounded-md flex items-center justify-center text-[#000000] shrink-0 border border-[#e6e6e6]"
                    style={{ backgroundColor: shape.color }}
                  >
                    {shape.type === 'cuboid' && (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                      </svg>
                    )}
                    {shape.type === 'cylinder' && (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <ellipse cx="12" cy="5" rx="9" ry="3" />
                      </svg>
                    )}
                    {shape.type === 'prism' && (
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polygon points="12,2 22,20 2,20" />
                      </svg>
                    )}
                  </div>

                  {/* Shape Name */}
                  <span className="truncate text-xs tracking-tight">{shape.name}</span>
                </div>

                {/* Right: Quick Lock, Visibility & Delete Buttons */}
                <div className={`flex items-center gap-1 shrink-0 transition-opacity ${
                  isLocked || isHidden ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}>
                  {/* Lock Toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLock(shape.id);
                    }}
                    title={isLocked ? 'Unlock Layer' : 'Lock Layer'}
                    className={`p-1 rounded-full transition-colors ${
                      isSelected
                        ? 'hover:bg-white/20 text-white'
                        : 'hover:bg-[#e6e6e6] text-[#000000]'
                    } ${isLocked ? 'opacity-100 text-amber-600' : 'opacity-60 hover:opacity-100'}`}
                  >
                    {isLocked ? (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                      </svg>
                    )}
                  </button>

                  {/* Visibility Toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisibility(shape.id);
                    }}
                    title={isHidden ? 'Show Layer' : 'Hide Layer'}
                    className={`p-1 rounded-full transition-colors ${
                      isSelected
                        ? 'hover:bg-white/20 text-white'
                        : 'hover:bg-[#e6e6e6] text-[#000000]'
                    } ${isHidden ? 'opacity-100' : 'opacity-60 hover:opacity-100'}`}
                  >
                    {isHidden ? (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>

                  {/* Delete Layer */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteShape(shape.id);
                    }}
                    title="Delete Layer"
                    className={`p-1 rounded-full transition-colors ${
                      isSelected
                        ? 'hover:bg-white/20 text-white'
                        : 'hover:bg-[#e6e6e6] text-[#000000]'
                    } opacity-60 hover:opacity-100`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Panel Footer Shortcuts Hint */}
      <div className="p-2.5 border-t border-[#e6e6e6] bg-[#f7f7f5] text-[11px] text-[#000000]/70 flex items-center justify-between font-mono tracking-[0.60px] uppercase">
        <span>[ / ] = Reorder</span>
        <span>Shift+Click = Multi</span>
      </div>
    </aside>
  );
}
