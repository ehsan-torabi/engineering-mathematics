'use client';

import { useEffect } from 'react';

/**
 * Registers the app's offline service worker once in the browser.
 * Safely skips registration when unsupported or when running on localhost
 * dev errors without affecting app behavior.
 */
export default function PWARegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Non-fatal: app continues working normally without offline cache
        });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
      return () => window.removeEventListener('load', register);
    }
  }, []);

  return null;
}
