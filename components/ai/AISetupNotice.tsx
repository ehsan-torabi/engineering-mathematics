'use client';

import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Settings2, X } from 'lucide-react';
import type { AIConfigStatus } from '@/lib/ai-settings';

interface AISetupNoticeProps {
  configStatus: AIConfigStatus;
  /** True when the user just tried to send a message while unconfigured */
  emphasized?: boolean;
  onOpenSettings: () => void;
  onDismiss?: () => void;
}

/**
 * Actionable setup prompt shown above the composer whenever the assistant
 * is not yet configured (or when the user tries to submit a message without
 * configuring a provider, API key, and model). Explains clearly how to set
 * up cloud APIs or local models and jumps straight to settings.
 */
export default function AISetupNotice({
  configStatus,
  emphasized = false,
  onOpenSettings,
  onDismiss,
}: AISetupNoticeProps) {
  const [showSteps, setShowSteps] = useState(emphasized);

  if (configStatus.configured || configStatus.reason === 'checking') {
    return null;
  }

  const expanded = emphasized || showSteps;

  return (
    <div
      role="alert"
      className={`animate-rise border-t px-3 py-2.5 sm:px-4 ${
        emphasized
          ? 'border-warn-line bg-warn-soft'
          : 'border-line bg-warn-soft/70'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold leading-5 text-warn-ink">
              {emphasized
                ? 'پیام ارسال نشد — ابتدا مدل هوش مصنوعی را پیکربندی کنید'
                : 'دستیار هوشمند هنوز پیکربندی نشده است'}
            </p>
            <div className="flex items-center gap-1">
              {!emphasized && (
                <button
                  type="button"
                  onClick={() => setShowSteps((prev) => !prev)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-warn-ink transition-colors hover:bg-warn-tint"
                >
                  <span>{expanded ? 'بستن راهنما' : 'راهنمای تنظیم'}</span>
                  {expanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              {emphasized && onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="بستن هشدار"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-warn-ink/80 transition-colors hover:bg-warn-tint hover:text-warn-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-0.5 text-[11px] leading-5 text-warn-ink/90">
            {configStatus.message}
            {emphasized ? ' متن پیام شما نگه داشته شده است.' : ''}
          </p>

          {expanded && (
            <ol className="mt-2 list-decimal space-y-1 ps-4 text-[11px] leading-5 text-ink-2">
              <li>
                روی دکمه <strong>«تنظیم مدل و کلید API»</strong> در پایین بزنید.
              </li>
              <li>
                یکی از ارائه‌دهندگان را انتخاب کنید: <strong>Google Gemini</strong>،{' '}
                <strong>OpenAI</strong>، <strong>OpenRouter</strong>، <strong>DeepSeek</strong>{' '}
                یا سرویس محلی (<strong>Ollama</strong> / <strong>LM Studio</strong>).
              </li>
              <li>
                <strong>کلید API</strong> خود را وارد کرده و <strong>نام مدل</strong> را تأیید
                کنید (برای Ollama و LM Studio کلید لازم نیست).
              </li>
              <li>
                روی <strong>«ذخیره و بازگشت به گفت‌وگو»</strong> بزنید و پیامتان را بفرستید.
              </li>
            </ol>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent-solid px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
            >
              <Settings2 className="h-3.5 w-3.5" />
              تنظیم مدل و کلید API
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
