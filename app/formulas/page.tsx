import type { Metadata } from 'next';
import AppChrome, { AppShell } from '@/components/shell/AppChrome';
import CheatSheetClient from '@/components/formulas/CheatSheetClient';

export const metadata: Metadata = {
  title: 'برگه فرمول قابل چاپ (Cheat Sheet)',
  description:
    'مرجع فشرده و قابل چاپ تمام فرمول‌ها، اتحادها و شرایط مرزی ریاضیات مهندسی برای شب امتحان.',
  alternates: { canonical: '/formulas' },
};

export default function FormulasPage() {
  return (
    <AppChrome>
      <AppShell>
        <CheatSheetClient />
      </AppShell>
    </AppChrome>
  );
}
