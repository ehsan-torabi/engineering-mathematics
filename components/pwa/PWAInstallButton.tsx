'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '@/components/pwa/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'icon' | 'menu' | 'pill';
  onAction?: () => void;
}

/**
 * In-app install prompt trigger. Uses the native Chromium/Android prompt when
 * available, shows a Persian Safari guide modal on iOS, and hides completely
 * when already running in standalone installed mode.
 */
export default function PWAInstallButton({
  variant = 'icon',
  onAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'icon' && (
        <button
          type="button"
          onClick={handleClick}
          aria-label="نصب اپلیکیشن آفلاین"
          title="نصب اپلیکیشن روی دستگاه"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent-line bg-accent-soft text-accent-deep transition-colors hover:bg-accent-tint dark:text-accent"
        >
          <Download className="h-4.5 w-4.5" />
        </button>
      )}

      {variant === 'pill' && (
        <button
          type="button"
          onClick={handleClick}
          className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-accent-line bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent-deep transition-colors hover:bg-accent-tint dark:text-accent"
        >
          <Download className="h-3.5 w-3.5" />
          نصب اپ آفلاین
        </button>
      )}

      {variant === 'menu' && (
        <button
          type="button"
          onClick={handleClick}
          className="flex min-h-[46px] w-full items-center gap-3 rounded-xl bg-accent-soft px-3 py-2 text-start text-sm font-bold text-accent-deep transition-colors hover:bg-accent-tint dark:text-accent"
        >
          <Download className="h-4.5 w-4.5 shrink-0" />
          نصب اپلیکیشن (مطالعه آفلاین)
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 p-3 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب روی آیفون و آیپد"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
        >
          <div className="animate-overlay w-full max-w-sm rounded-2xl border border-line-strong bg-surface p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-ink">
                نصب روی آیفون و آیپد (Safari)
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="بستن"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 hover:bg-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2.5 text-xs leading-6 text-ink-2">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-[11px] font-bold text-accent-deep dark:text-accent">
                  ۱
                </span>
                <span>
                  در نوار پایین Safari روی دکمه{' '}
                  <strong className="inline-flex items-center gap-1 text-ink">
                    <Share className="inline h-3.5 w-3.5" />
                    Share
                  </strong>{' '}
                  بزن.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-[11px] font-bold text-accent-deep dark:text-accent">
                  ۲
                </span>
                <span>
                  به پایین برو و گزینه{' '}
                  <strong className="inline-flex items-center gap-1 text-ink">
                    <PlusSquare className="inline h-3.5 w-3.5" />
                    Add to Home Screen
                  </strong>{' '}
                  را انتخاب کن.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                onAction?.();
              }}
              className="mt-4 min-h-[42px] w-full rounded-xl bg-accent-solid py-2 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
