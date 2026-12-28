'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Send, Settings2, Sigma, Square, X } from 'lucide-react';
import MathKeyboard from '@/components/ai/MathKeyboard';

/**
 * Shared prompt composer for the assistant drawer and the full-page
 * assistant: modern full-width two-tier card so the textarea gets 100%
 * width on Android and desktop, touch-safe math keyboard (doesn't blur
 * the textarea), Android-friendly Enter behavior (newline on touch
 * keyboards, Enter-to-send on desktop), safe-area inset handling, and
 * unconfigured-state affordance that never swallows the user's draft.
 */

interface AssistantComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isBusy: boolean;
  onStop: () => void;
  /** False when the AI provider/key/model is not yet configured */
  isConfigured?: boolean;
  /** True while checking server env keys before deciding readiness */
  isCheckingConfig?: boolean;
  /** Opens the AI settings modal/tab when user taps the config hint */
  onOpenSettings?: () => void;
  quickPrompts?: string[];
  /** Chip click sends the prompt directly (drawer behavior); when absent, chips fill the textarea */
  onQuickPromptSend?: (prompt: string) => void;
  placeholder?: string;
  /** Focus the textarea on mount on desktop (skipped on touch devices) */
  autoFocus?: boolean;
  id?: string;
}

const MAX_PROMPT_CHIP_CHARS = 58;

export default function AssistantComposer({
  value,
  onChange,
  onSend,
  isBusy,
  onStop,
  isConfigured = true,
  isCheckingConfig = false,
  onOpenSettings,
  quickPrompts,
  onQuickPromptSend,
  placeholder,
  autoFocus = false,
  id = 'assistant-prompt',
}: AssistantComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Detect coarse pointer (Android/iOS) so Enter adds a newline instead of
  // accidentally submitting mid-sentence, and autoFocus doesn't hijack view.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const sync = () => setIsTouchDevice(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (!autoFocus) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      return;
    }
    textareaRef.current?.focus();
  }, [autoFocus]);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxPx = isTouchDevice ? 132 : 192;
    el.style.height = `${Math.min(el.scrollHeight, maxPx)}px`;
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (value === '') {
      el.style.height = '';
      return;
    }
    el.style.height = 'auto';
    const maxPx = isTouchDevice ? 132 : 192;
    el.style.height = `${Math.min(el.scrollHeight, maxPx)}px`;
  }, [value, isTouchDevice]);

  /**
   * Splice `text` at the current selection and restore focus + caret
   * position after React commits the controlled value.
   */
  const insertAtCaret = (text: string, caret: number) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? start;
    const safeCaret = Math.min(Math.max(caret, 0), text.length);
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      const fresh = textareaRef.current;
      if (fresh) {
        fresh.focus();
        const pos = start + safeCaret;
        fresh.setSelectionRange(pos, pos);
        adjustHeight();
      }
    });
  };

  const resolvedPlaceholder =
    placeholder ??
    (!isConfigured && !isCheckingConfig
      ? 'ابتدا مدل هوش مصنوعی را تنظیم کنید…'
      : 'سوال ریاضی‌ات را بنویس…');

  const canAttemptSend = value.trim().length > 0 && !isBusy;
  const showQuickPrompts =
    Boolean(quickPrompts && quickPrompts.length > 0) &&
    !isKeyboardOpen &&
    !(isTouchDevice && value.length > 0);

  return (
    <div className="shrink-0 border-t border-line bg-surface px-2.5 pt-2 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-3">
      <div className="mx-auto max-w-3xl">
        {showQuickPrompts && quickPrompts && (
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isBusy}
                onClick={() =>
                  onQuickPromptSend ? onQuickPromptSend(qp) : onChange(qp)
                }
                className="shrink-0 rounded-full border border-line bg-panel px-3 py-1.5 text-[11px] font-semibold text-ink-2 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent-deep disabled:opacity-50 dark:hover:text-accent"
              >
                {Array.from(qp).length > MAX_PROMPT_CHIP_CHARS
                  ? `${Array.from(qp).slice(0, MAX_PROMPT_CHIP_CHARS).join('')}…`
                  : qp}
              </button>
            ))}
          </div>
        )}

        {isKeyboardOpen && (
          <MathKeyboard
            id="math-keyboard"
            onInsert={(text, caret) => insertAtCaret(text, caret)}
            onClose={() => setIsKeyboardOpen(false)}
          />
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className={`rounded-2xl border bg-paper transition-colors ${
            !isConfigured && !isCheckingConfig
              ? 'border-warn-line focus-within:border-warn focus-within:bg-surface'
              : 'border-line-strong focus-within:border-accent focus-within:bg-surface'
          }`}
        >
          {/* Full-width input row — no cramped side buttons eating mobile width */}
          <textarea
            ref={textareaRef}
            id={id}
            rows={1}
            dir="rtl"
            enterKeyHint={isTouchDevice ? 'enter' : 'send'}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              adjustHeight();
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              // On Android/iOS touch keyboards, Return inserts a newline cleanly.
              // On desktop, Enter submits and Shift+Enter inserts a newline.
              if (isTouchDevice || e.shiftKey) return;
              e.preventDefault();
              if (canAttemptSend) onSend();
            }}
            placeholder={resolvedPlaceholder}
            aria-label="متن پرسش"
            className="block max-h-32 min-h-[48px] w-full resize-none bg-transparent px-3.5 pt-3 pb-1.5 text-start text-base leading-6 text-ink outline-none placeholder:text-ink-4 sm:max-h-48 sm:min-h-[52px] sm:px-4 sm:text-sm sm:leading-6"
          />

          {/* Clean bottom action toolbar */}
          <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1 sm:px-2.5 sm:pb-2.5">
            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setIsKeyboardOpen((prev) => !prev)}
                aria-expanded={isKeyboardOpen}
                aria-controls="math-keyboard"
                aria-label="کیبورد ریاضی: درج فرمول در متن"
                title="کیبورد ریاضی (درج فرمول)"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors sm:h-8 ${
                  isKeyboardOpen
                    ? 'border-accent bg-accent-soft text-accent-deep dark:text-accent'
                    : 'border-transparent bg-muted/70 text-ink-2 hover:border-line-strong hover:bg-muted hover:text-ink'
                }`}
              >
                <Sigma className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">فرمول</span>
              </button>

              {value.length > 0 && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange('');
                    textareaRef.current?.focus();
                  }}
                  aria-label="پاک کردن متن"
                  title="پاک کردن متن"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-4 transition-colors hover:bg-muted hover:text-ink sm:h-8 sm:w-8"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {!isConfigured && !isCheckingConfig && onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex h-9 min-w-0 items-center gap-1 rounded-xl border border-warn-line bg-warn-soft px-2.5 text-[11px] font-bold text-warn-ink transition-colors hover:bg-warn-tint sm:h-8"
                >
                  <Settings2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">تنظیم مدل</span>
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isTouchDevice && isConfigured && (
                <span className="hidden text-[11px] text-ink-4 md:inline">
                  Enter ارسال · Shift+Enter خط جدید
                </span>
              )}

              {isBusy ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="توقف پاسخ"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-danger-line bg-danger-soft px-3.5 text-xs font-bold text-danger-ink transition-colors hover:bg-danger-tint sm:h-8"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>توقف</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canAttemptSend}
                  aria-label={
                    !isConfigured && !isCheckingConfig
                      ? 'ارسال نیاز به تنظیم مدل دارد'
                      : 'ارسال پیام'
                  }
                  title={
                    !isConfigured && !isCheckingConfig
                      ? 'ابتدا مدل هوش مصنوعی را تنظیم کنید'
                      : 'ارسال پیام'
                  }
                  className={`inline-flex h-9 min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors disabled:opacity-40 sm:h-8 ${
                    !isConfigured && !isCheckingConfig
                      ? 'bg-warn-solid text-white hover:bg-warn'
                      : 'bg-accent-solid text-white hover:bg-accent-deep'
                  }`}
                >
                  <Send className="h-4 w-4 rtl:-scale-x-100" />
                  <span>ارسال</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
