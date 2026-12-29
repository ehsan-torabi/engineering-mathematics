import type { Metadata } from 'next';
import AppChrome, { AppShell } from '@/components/shell/AppChrome';
import FlashcardsClient from '@/components/formulas/FlashcardsClient';

export const metadata: Metadata = {
  title: 'فلش‌کارت فرمول‌ها و قضایا',
  description:
    'مرور فعال تمام فرمول‌ها، اتحادها و قضایای ریاضیات مهندسی با فلش‌کارت‌های تعاملی و امتیازدهی تسلط.',
  alternates: { canonical: '/flashcards' },
};

export default function FlashcardsPage() {
  return (
    <AppChrome>
      <AppShell>
        <FlashcardsClient />
      </AppShell>
    </AppChrome>
  );
}
