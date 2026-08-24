'use client';

import React, { useEffect, useRef, useState } from 'react';

interface TopBarProps {
  onExportSvg: () => void;
  onExportPng: () => void;
  isExporting?: boolean;
  hasShapes: boolean;
  isChatOpen?: boolean;
  onToggleChat?: () => void;
}

export default function TopBar({
  onExportSvg,
  onExportPng,
  isExporting = false,
  hasShapes,
  isChatOpen = false,
  onToggleChat,
}: TopBarProps) {
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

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
    <div className="w-full flex items-center justify-between gap-3 px-4 py-2.5 bg-[#ffffff] border-b border-[#e6e6e6] z-30 shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#000000] flex items-center justify-center text-white shrink-0">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>
        <span className="text-xs font-semibold tracking-tight text-[#000000] hidden sm:inline">
          Isometric God
        </span>
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center gap-2 shrink-0">
        {onToggleChat && (
          <button
            onClick={onToggleChat}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              isChatOpen
                ? 'bg-[#000000] text-[#ffffff] border-[#000000]'
                : 'bg-[#ffffff] text-[#000000] border-[#e6e6e6] hover:bg-[#f7f7f5]'
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="none"
            >
              <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
            </svg>
            <span>AI Assistant</span>
          </button>
        )}
        <button
          title="Sign in (not yet available — local-first only)"
          className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#000000] hover:bg-[#f7f7f5] transition-all whitespace-nowrap"
        >
          Sign in
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
            disabled={isExporting || !hasShapes}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#000000] text-[#ffffff] hover:bg-[#171717] transition-all disabled:opacity-30 whitespace-nowrap"
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
            <svg className="w-3 h-3 opacity-80 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f7f7f5] border border-[#e6e6e6] text-[#000000]">SVG</span>
                <span>Vector SVG File</span>
              </button>
              <button
                onClick={() => {
                  setExportDropdownOpen(false);
                  onExportPng();
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#000000] hover:bg-[#f7f7f5] flex items-center gap-2 transition-colors"
              >
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#f7f7f5] border border-[#e6e6e6] text-[#000000]">PNG</span>
                <span>High-Res Image (2x)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
