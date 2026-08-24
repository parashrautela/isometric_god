'use client';

import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';

interface MessageScrollerContextType {
  isAtBottom: boolean;
  scrollToBottom: (smooth?: boolean) => void;
  viewportRef: React.RefObject<HTMLDivElement | null>;
}

const MessageScrollerContext = createContext<MessageScrollerContextType | null>(null);

export function useMessageScroller() {
  const context = useContext(MessageScrollerContext);
  if (!context) {
    throw new Error('useMessageScroller must be used within a MessageScrollerProvider');
  }
  return context;
}

export function MessageScrollerProvider({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const scrollToBottom = useCallback((smooth = true) => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({
        top: viewportRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
      setIsAtBottom(true);
    }
  }, []);

  return (
    <MessageScrollerContext.Provider value={{ isAtBottom, scrollToBottom, viewportRef }}>
      {children}
    </MessageScrollerContext.Provider>
  );
}

export function MessageScroller({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`relative flex flex-col flex-1 min-h-0 overflow-hidden ${className}`}>{children}</div>;
}

export function MessageScrollerViewport({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { viewportRef, scrollToBottom } = useMessageScroller();
  const prevScrollHeightRef = useRef<number>(0);
  const isPinnedToBottomRef = useRef(true);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const threshold = 40; // px tolerance
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= threshold;
    isPinnedToBottomRef.current = atBottom;
  };

  // Auto-scroll when children change if pinned to bottom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    if (isPinnedToBottomRef.current) {
      scrollToBottom(false);
    }
    prevScrollHeightRef.current = el.scrollHeight;
  });

  return (
    <div
      ref={viewportRef}
      onScroll={handleScroll}
      className={`flex-1 overflow-y-auto overflow-x-hidden p-3.5 space-y-3.5 overscroll-contain ${className}`}
      style={{ scrollbarWidth: 'thin' }}
    >
      {children}
    </div>
  );
}

export function MessageScrollerContent({
  children,
  ariaBusy = false,
  className = '',
}: {
  children: ReactNode;
  ariaBusy?: boolean;
  className?: string;
}) {
  return (
    <div
      role="log"
      aria-relevant="additions"
      aria-busy={ariaBusy}
      className={`flex flex-col gap-3.5 ${className}`}
    >
      {children}
    </div>
  );
}

export function MessageScrollerButton({
  label = 'Scroll to latest',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  const { isAtBottom, scrollToBottom } = useMessageScroller();

  if (isAtBottom) return null;

  return (
    <button
      onClick={() => scrollToBottom(true)}
      aria-label={label}
      className={`absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[#000000] text-[#ffffff] text-xs font-medium shadow-md hover:bg-[#1a1a1a] transition-all flex items-center gap-1.5 z-10 animate-in fade-in slide-in-from-bottom-2 duration-150 ${className}`}
    >
      <svg
        className="w-3.5 h-3.5 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
