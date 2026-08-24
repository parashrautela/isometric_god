'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Shape } from '@/lib/isometric/types';
import { AiAction } from '@/lib/isometric/ai-tools';
import {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerButton,
} from './ui/MessageScroller';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  actions?: AiAction[];
  timestamp: number;
  isError?: boolean;
}

interface ChatPanelProps {
  shapes: Shape[];
  selectedShapeIds: string[];
  onExecuteAiActions: (actions: AiAction[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  'Add a lilac tower next to the center',
  'Create a 3-step staircase with cuboids',
  'Turn selected shapes into mint',
  'Stack a pink cylinder on top of the tower',
  'Add a coral access ramp',
];

export default function ChatPanel({
  shapes,
  selectedShapeIds,
  onExecuteAiActions,
  isOpen,
  onClose,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [imageAttachment, setImageAttachment] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorBanner('Please select an image file (PNG, JPEG, WebP, etc.).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageAttachment(reader.result as string);
      setErrorBanner(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
    // Reset file input value so the same file can be re-selected if removed
    e.target.value = '';
  };

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleFileSelect(file);
          break;
        }
      }
    }
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleSendMessage = useCallback(
    async (textToSend?: string) => {
      const promptText = (textToSend !== undefined ? textToSend : input).trim();
      const currentImage = imageAttachment;

      if ((!promptText && !currentImage) || isLoading) return;

      setErrorBanner(null);
      const userMsgId = `user-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: userMsgId,
        role: 'user',
        content: promptText || 'Analyze this image and recreate it in 3D isometric shapes.',
        imageUrl: currentImage || undefined,
        timestamp: Date.now(),
      };

      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setInput('');
      setImageAttachment(null);
      setIsLoading(true);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: promptText,
            imageUrl: currentImage || undefined,
            history: messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            shapes,
            selectedShapeIds,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to process AI chat command.');
        }

        const actions: AiAction[] = data.actions || [];
        const replyText = data.reply || 'Actions applied to canvas.';

        // Execute actions on canvas
        if (actions.length > 0) {
          onExecuteAiActions(actions);
        }

        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          actions: actions.length > 0 ? actions : undefined,
          timestamp: Date.now(),
        };

        setMessages([...nextMessages, assistantMsg]);
      } catch (err: any) {
        console.error('Chat error:', err);
        const errMsg = err.message || 'Something went wrong.';
        setErrorBanner(errMsg);

        const errorMsg: ChatMessage = {
          id: `assistant-err-${Date.now()}`,
          role: 'assistant',
          content: `Error: ${errMsg}`,
          timestamp: Date.now(),
          isError: true,
        };
        setMessages([...nextMessages, errorMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [input, imageAttachment, isLoading, messages, shapes, selectedShapeIds, onExecuteAiActions]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    setImageAttachment(null);
    setErrorBanner(null);
  };

  if (!isOpen) return null;

  return (
    <aside
      onPaste={handlePaste}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-88 max-w-[92vw] border-l border-[#e6e6e6] bg-[#ffffff] flex flex-col h-full shrink-0 z-20 shadow-sm transition-all animate-in slide-in-from-right duration-200 ${
        isDraggingFile ? 'ring-2 ring-[#000000] ring-inset' : ''
      }`}
    >
      {/* Hidden File Input for Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept="image/*"
        className="hidden"
      />

      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e6e6e6] bg-[#ffffff]">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center">
            <svg
              className="w-3 h-3"
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="none"
            >
              <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-[#000000] tracking-tight">AI Assistant</span>
          {selectedShapeIds.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[#f7f7f5] text-[#000000] border border-[#e6e6e6]">
              {selectedShapeIds.length} sel
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={handleResetChat}
              title="Reset conversation"
              className="p-1 text-[#000000]/60 hover:text-[#000000] hover:bg-[#f7f7f5] rounded transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
            </button>
          )}

          <button
            onClick={onClose}
            title="Close Assistant"
            className="p-1 text-[#000000]/60 hover:text-[#000000] hover:bg-[#f7f7f5] rounded transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <MessageScrollerProvider>
        <MessageScroller className="flex-1 bg-[#fbfbf9]/40">
          <MessageScrollerViewport>
            <MessageScrollerContent ariaBusy={isLoading}>
              {/* Empty State */}
              {messages.length === 0 && (
                <div className="py-6 px-1 flex flex-col items-center text-center">
                  <div className="w-10 h-10 rounded-2xl bg-[#f4ecd6] flex items-center justify-center text-[#000000] mb-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                    </svg>
                  </div>
                  <h4 className="text-xs font-bold text-[#000000] mb-1">Canvas Copilot</h4>
                  <p className="text-[11px] text-[#000000]/70 mb-4 leading-relaxed max-w-[240px]">
                    Type a command or <strong>paste / upload an image</strong> to recreate it as 3D isometric shapes.
                  </p>

                  <div className="w-full flex flex-col gap-1.5 text-left">
                    <span className="text-[10px] font-medium text-[#595959] px-1">
                      Try prompts
                    </span>
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => handleSendMessage(prompt)}
                        className="w-full text-left text-xs px-3 py-2 rounded-xl bg-[#ffffff] border border-[#e6e6e6] hover:border-[#000000]/30 hover:bg-[#ffffff] text-[#000000] transition-all shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Message List */}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  {/* Bubble */}
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#000000] text-[#ffffff] rounded-br-sm'
                        : m.isError
                        ? 'bg-[#efd4d4] text-[#000000] border border-[#f3c9b6] rounded-bl-sm'
                        : 'bg-[#ffffff] text-[#000000] border border-[#e6e6e6] shadow-[0_1px_2px_rgba(0,0,0,0.03)] rounded-bl-sm'
                    }`}
                  >
                    {/* User Image Attachment in bubble */}
                    {m.imageUrl && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-white/20 max-w-[200px]">
                        <img
                          src={m.imageUrl}
                          alt="Uploaded reference"
                          className="w-full h-auto object-cover max-h-40 rounded"
                        />
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">{m.content}</p>

                    {/* Action Marker Badges */}
                    {m.actions && m.actions.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-[#e6e6e6] flex flex-col gap-1">
                        {m.actions.map((act, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-1.5 text-[11px] font-mono text-[#000000]/80 bg-[#f7f7f5] px-2 py-1 rounded-lg border border-[#e6e6e6]/60"
                          >
                            <span className="text-[#ff3d8b]">✦</span>
                            <span>{formatActionSummary(act)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Shimmer loading state */}
              {isLoading && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2 rounded-2xl bg-[#ffffff] border border-[#e6e6e6] text-xs flex items-center gap-2 text-[#000000]/70 shadow-sm animate-pulse">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#000000]/40 animate-ping" />
                    <span className="font-mono text-[11px]">Executing canvas edits...</span>
                  </div>
                </div>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>

          {/* Floating Jump to Latest Button */}
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>

      {/* Error / Key Banner */}
      {errorBanner && (
        <div className="px-3 py-2 bg-[#efd4d4] border-t border-[#f3c9b6] text-[11px] text-[#000000] flex items-start gap-1.5">
          <svg className="w-3.5 h-3.5 text-[#000000] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="flex-1 leading-snug break-words">
            <span>{errorBanner}</span>
          </div>
        </div>
      )}

      {/* Input Form with Upload Button & Paste Support */}
      <div className="p-3 border-t border-[#e6e6e6] bg-[#ffffff]">
        {/* Attached Image Preview Card */}
        {imageAttachment && (
          <div className="mb-2 relative inline-flex items-center gap-2 p-1.5 pr-3 bg-[#f7f7f5] rounded-xl border border-[#e6e6e6] animate-in fade-in slide-in-from-bottom-1 duration-150">
            <img
              src={imageAttachment}
              alt="Attached preview"
              className="w-10 h-10 object-cover rounded-lg border border-[#e6e6e6]"
            />
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-[#000000]">Image attached</span>
              <span className="text-[9px] font-mono text-[#000000]/50">Ready for visual analysis</span>
            </div>
            <button
              onClick={() => setImageAttachment(null)}
              title="Remove image"
              className="ml-auto w-5 h-5 rounded-full bg-[#000000]/10 hover:bg-[#000000]/20 flex items-center justify-center text-[#000000] transition-colors"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}

        <div className="relative flex flex-col border border-[#e6e6e6] rounded-2xl bg-[#ffffff] focus-within:border-[#000000] transition-colors shadow-sm">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={
              imageAttachment
                ? 'Describe what to build from this image...'
                : 'Type a command or paste an image...'
            }
            rows={2}
            className="w-full resize-none bg-transparent px-3 pt-2.5 pb-9 text-xs text-[#000000] placeholder:text-[#000000]/40 outline-none"
          />

          {/* Action Row: Upload Button + Send Button */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
            {/* Upload Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              title="Upload reference image (or paste directly with Cmd+V)"
              className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium text-[#000000]/70 hover:text-[#000000] hover:bg-[#f7f7f5] border border-transparent hover:border-[#e6e6e6] transition-all"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>Image</span>
            </button>

            {/* Send Button */}
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={(!input.trim() && !imageAttachment) || isLoading}
              aria-label="Send message"
              className="w-7 h-7 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center hover:bg-[#1a1a1a] disabled:opacity-30 disabled:hover:bg-[#000000] transition-all"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="mt-1.5 px-1 flex items-center justify-between text-[10px] text-[#000000]/40 font-mono">
          <span>Paste image or press Enter to send</span>
        </div>
      </div>
    </aside>
  );
}

function formatActionSummary(action: AiAction): string {
  switch (action.type) {
    case 'create_shape':
      return `Created ${action.params.type}${action.params.name ? ` "${action.params.name}"` : ''}`;
    case 'update_shape':
      return `Updated shape`;
    case 'set_color':
      return `Recolored (${action.params.color})`;
    case 'set_opacity':
      return `Opacity ${Math.round(action.params.opacity * 100)}%`;
    case 'set_stroke':
      return `Stroke updated`;
    case 'set_shadow':
      return `Shadow ${action.params.enabled ? 'enabled' : 'disabled'}`;
    case 'delete_shape':
      return `Deleted ${action.params.ids.length} shape(s)`;
    case 'select_shape':
      return `Selected ${action.params.ids.length} shape(s)`;
    case 'duplicate_shape':
      return `Duplicated ${action.params.ids.length} shape(s)`;
    case 'clear_canvas':
      return `Cleared canvas`;
    default:
      return 'Action executed';
  }
}
