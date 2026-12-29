'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/components/pwa/usePWAInstall';

/**
 * Non-intrusive connectivity banner shown only when the browser goes offline.
 */
export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] end-4 z-40 flex items-center gap-2 rounded-xl border border-warn-line bg-warn-soft px-3 py-2 text-xs font-bold text-warn-ink shadow-lg sm:bottom-5 sm:end-6"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-warn" />
      <span>حالت آفلاین — نمایش نسخهٔ ذخیره‌شده</span>
    </div>
  );
}
