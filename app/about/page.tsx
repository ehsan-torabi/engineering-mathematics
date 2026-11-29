import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowLeft, Bot, Github, Globe, Sigma} from 'lucide-react';
import AppChrome, {AppShell} from '@/components/shell/AppChrome';

export const metadata: Metadata = {
  title: 'درباره سازنده',
  description:
    'سازنده آزمایشگاه تعاملی ریاضیات مهندسی؛ وب‌سایت شخصی و پروفایل گیت‌هاب. این وب‌اپ به‌طور کامل با هوش مصنوعی ساخته شده است و مخزن آن برای مشارکت باز است.',
  alternates: {canonical: '/about'},
};

const REPO_URL = 'https://github.com/ehsan-torabi/engineering-mathematics';
const PROFILE_URL = 'https://ehsantorabi.ir';
const GITHUB_PROFILE_URL = 'https://github.com/ehsan-torabi';

export default function AboutPage() {
  return (
    <AppChrome>
      <AppShell>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          {/* ── Identity ── */}
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent-solid font-mono text-xl font-bold text-white"
            >
              ET
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold leading-9 text-ink">
                احسان ترابی فارسانی
              </h1>
              <p className="mt-1 text-sm text-ink-3">
                سازنده آزمایشگاه تعاملی ریاضیات مهندسی
              </p>
            </div>
          </div>

          {/* ── Social links ── */}
          <section aria-labelledby="social-title" className="mt-8">
            <h2 id="social-title" className="mb-3 text-sm font-bold text-ink-3">
              شبکه‌ها و روابط
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
              >
                <Globe className="h-5 w-5 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    وب‌سایت شخصی
                  </span>
                  <span className="block font-mono text-xs text-ink-3" dir="ltr">
                    ehsantorabi.ir
                  </span>
                </span>
              </a>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
              >
                <Github className="h-5 w-5 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    پروفایل گیت‌هاب
                  </span>
                  <span className="block font-mono text-xs text-ink-3" dir="ltr">
                    github.com/ehsan-torabi
                  </span>
                </span>
              </a>
            </div>
          </section>

          {/* ── Built fully with AI ── */}
          <section aria-labelledby="ai-title" className="mt-6">
            <h2 id="ai-title" className="mb-3 text-sm font-bold text-ink-3">
              این آزمایشگاه چگونه ساخته شد؟
            </h2>
            <div className="rounded-xl border border-accent-line bg-accent-soft p-5">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 shrink-0 text-accent" />
                <h3 className="text-sm font-bold text-ink">
                  ساخته‌شده به‌طور کامل با هوش مصنوعی
                </h3>
              </div>
              <p className="mt-2 text-sm leading-7 text-ink-2">
                تمام اجزای این وب‌اپ — درس‌نامه‌ها و مثال‌های حل‌شده،
                آزمایشگاه‌های تعاملی، بانک امتحانات، دستیار هوشمند و همین
                رابط کاربری — به‌طور کامل توسط عامل‌های کدنویسِ هوش مصنوعی
                طراحی، کدنویسی و آزمایش شده‌اند.
              </p>
            </div>
          </section>

          {/* ── Contribute ── */}
          <section aria-labelledby="contribute-title" className="mt-6">
            <h2 id="contribute-title" className="mb-3 text-sm font-bold text-ink-3">
              مشارکت در توسعه
            </h2>
            <div className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center gap-2">
                <Github className="h-5 w-5 shrink-0 text-ink" />
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="font-mono text-sm font-bold text-ink hover:text-accent-deep dark:hover:text-accent"
                >
                  ehsan-torabi/engineering-mathematics
                </a>
              </div>
              <p className="mt-2 text-sm leading-7 text-ink-2">
                کد پروژه به‌صورت عمومی در گیت‌هاب منتشر شده است. برای افزودن
                مبحث جدید، اصلاح محتوا یا گزارش اشکال، ایشو باز کنید یا pull
                request بفرستید؛ مشارکت‌ها خوش‌آمدند.
              </p>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-deep"
              >
                <Github className="h-4 w-4" />
                مشاهده مخزن در گیت‌هاب
              </a>
            </div>
          </section>

          {/* ── Back to course ── */}
          <Link
            href="/"
            className="mt-8 flex items-center gap-2 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
          >
            <Sigma className="h-5 w-5 shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-ink">
                بازگشت به نقشه دوره
              </span>
              <span className="block text-xs text-ink-3">
                ادامه مطالعه از جایی که رها کردید
              </span>
            </span>
            <ArrowLeft className="h-4 w-4 shrink-0 text-ink-4" />
          </Link>
        </div>
      </AppShell>
    </AppChrome>
  );
}
