import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'آزمایشگاه ریاضیات مهندسی',
    short_name: 'ریاضی مهندسی',
    description:
      'درس‌نامه، فرمول‌ها، فلش‌کارت، آزمایشگاه تعاملی و بانک امتحانات ریاضیات مهندسی با قابلیت مطالعه آفلاین.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    dir: 'rtl',
    lang: 'fa',
    background_color: '#f8fafc',
    theme_color: '#0284c7',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
