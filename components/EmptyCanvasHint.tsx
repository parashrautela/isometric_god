'use client';

import React from 'react';
import { ToolMode } from '@/lib/isometric/types';

interface EmptyCanvasHintProps {
  onSetToolMode: (mode: ToolMode) => void;
  onAddSampleStarter: () => void;
}

export default function EmptyCanvasHint({
  onSetToolMode,
  onAddSampleStarter,
}: EmptyCanvasHintProps) {
  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6 z-10">
      <div className="pointer-events-auto max-w-md w-full bg-[#ffffff] backdrop-blur-md rounded-2xl border border-[#e6e6e6] p-7 shadow-sm text-center flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
        {/* Isometric Icon */}
        <div className="w-12 h-12 rounded-full bg-[#f7f7f5] border border-[#e6e6e6] flex items-center justify-center text-[#000000] mb-4">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>

        {/* Eyebrow & Title */}
        <span className="text-[11px] font-mono uppercase tracking-[0.54px] text-[#000000]/60 mb-1">
          Isometric Studio
        </span>
        <h2 className="text-xl font-semibold text-[#000000] mb-2 tracking-tight">
          Your Canvas is Ready
        </h2>
        <p className="text-xs text-[#000000]/70 mb-6 leading-relaxed max-w-sm">
          Place 3D cuboids, cylinders, and prisms with authentic 30° projection, or load a curated isometric diorama.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
          <button
            onClick={() => onSetToolMode('place-cuboid')}
            className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#000000] text-[#ffffff] hover:bg-[#171717] transition-all flex items-center gap-2 shadow-xs"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Place Cuboid (C)</span>
          </button>

          <button
            onClick={onAddSampleStarter}
            className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#ffffff] text-[#000000] border border-[#e6e6e6] hover:bg-[#f7f7f5] transition-all flex items-center gap-2"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 17 12 22 22 17" />
              <polyline points="2 12 12 17 22 12" />
            </svg>
            <span>Load Sample Scene</span>
          </button>
        </div>

        {/* Keyboard hints */}
        <div className="mt-6 pt-4 border-t border-[#f1f1f1] w-full flex items-center justify-center gap-4 text-[10px] font-mono uppercase tracking-[0.54px] text-[#000000]/50">
          <span>[ / ] = Layers</span>
          <span>•</span>
          <span>C/Y/P = Shapes</span>
          <span>•</span>
          <span>⌘Z = Undo</span>
        </div>
      </div>
    </div>
  );
}
