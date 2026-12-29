'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Sigma,
  ChevronDown,
  ChevronLeft,
  Sun,
  Moon,
  BookMarked,
  FileText,
  PenTool,
  Bot,
  GraduationCap,
  Check,
  Menu,
  X,
  Info,
  Home,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '@/lib/curriculum-data';
import { useStudyProgress } from '@/lib/study-progress-context';
import { faNum } from '@/lib/persian-digits';
import PWAInstallButton from '@/components/pwa/PWAInstallButton';

const STORAGE_KEY_THEME = 'eng_math_theme_v1';

interface TopBarProps {
  onOpenFormulas: () => void;
  onOpenPdf: () => void;
  onToggleScratchpad: () => void;
  onOpenAI: () => void;
}

function readModuleIdFromPathname(pathname: string) {
  const match = pathname.match(/^\/module\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function getPageSubtitle(pathname: string): string | null {
  if (pathname === '/exams') return 'بانک امتحانات';
  if (pathname === '/formulas') return 'برگه فرمول‌ها';
  if (pathname === '/flashcards') return 'فلش‌کارت فرمول‌ها';
  if (pathname === '/assistant') return 'دستیار هوشمند';
  if (pathname === '/about') return 'درباره سازنده';
  return null;
}

/**
 * Slim persistent chrome with a real breadcrumb.
 * On desktop (md+): brand + chapter switcher + quick tool icon bar.
 * On mobile (<md): uncluttered single-row bar with brand/chapter switcher,
 * primary AI button, and a tools menu sheet so the title always has room.
 */
export default function TopBar({
  onOpenFormulas,
  onOpenPdf,
  onToggleScratchpad,
  onOpenAI,
}: TopBarProps) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const { moduleMastery } = useStudyProgress();

  const activeModuleId = readModuleIdFromPathname(pathname);
  const isModuleView = activeModuleId !== null;
  const activeModule =
    CURRICULUM_MODULES.find((m) => m.id === activeModuleId) ||
    CURRICULUM_MODULES[0];
  const pageSubtitle = getPageSubtitle(pathname);

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  const handleToggleDarkMode = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem(STORAGE_KEY_THEME, next ? 'dark' : 'light');
    } catch {
      // Ignore storage write error
    }
  };

  // Close switcher on outside click or Escape
  useEffect(() => {
    if (!isSwitcherOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!switcherRef.current?.contains(e.target as Node)) {
        setIsSwitcherOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSwitcherOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSwitcherOpen]);

  // Close mobile menu on Escape and lock background scroll while open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const closeMenuAndRun = (fn: () => void) => {
    setIsMobileMenuOpen(false);
    fn();
  };

  const toolButtonClass =
    'flex h-10 w-10 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-muted hover:text-ink';

  const activeShortClean = activeModule.shortTitle.replace(/^\d+\.\s*/, '');

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Start: brand + breadcrumb */}
          <nav aria-label="breadcrumb" className="flex min-w-0 flex-1 items-center">
            <ol className="flex min-w-0 items-center gap-1">
              <li className="flex shrink-0 items-center">
                <Link
                  href="/"
                  aria-label="صفحه اصلی دوره"
                  className="flex min-h-[40px] items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-muted"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-solid text-white">
                    <Sigma className="h-4.5 w-4.5" />
                  </span>
                  <span
                    className={`whitespace-nowrap text-sm font-bold text-ink ${
                      isModuleView || pageSubtitle ? 'hidden md:inline' : 'inline'
                    }`}
                  >
                    ریاضیات مهندسی
                  </span>
                </Link>
              </li>

              {/* Non-module route subtitle on mobile/desktop */}
              {!isModuleView && pageSubtitle && (
                <li className="flex min-w-0 items-center gap-1">
                  <ChevronLeft
                    className="h-4 w-4 shrink-0 text-ink-4"
                    aria-hidden="true"
                  />
                  <span
                    aria-current="page"
                    className="truncate px-1 text-sm font-bold text-ink"
                  >
                    {pageSubtitle}
                  </span>
                </li>
              )}

              {/* Module breadcrumb switcher */}
              {isModuleView && (
                <li className="flex min-w-0 flex-1 items-center gap-1">
                  <ChevronLeft
                    className="h-4 w-4 shrink-0 text-ink-4"
                    aria-hidden="true"
                  />
                  <div ref={switcherRef} className="relative min-w-0 flex-1 sm:flex-initial">
                    <button
                      type="button"
                      onClick={() => setIsSwitcherOpen((prev) => !prev)}
                      aria-expanded={isSwitcherOpen}
                      aria-haspopup="listbox"
                      aria-current="page"
                      className="flex min-h-[40px] max-w-full min-w-0 items-center gap-1 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-muted"
                    >
                      <span className="truncate text-sm font-bold text-ink">
                        <span className="sm:hidden">{activeShortClean}</span>
                        <span className="hidden sm:inline">{activeModule.shortTitle}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-4 transition-transform ${
                          isSwitcherOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isSwitcherOpen && (
                      <>
                        {/* Subtle mobile backdrop for chapter switcher */}
                        <div
                          className="fixed inset-0 top-14 z-30 bg-ink/25 sm:hidden"
                          aria-hidden="true"
                          onClick={() => setIsSwitcherOpen(false)}
                        />
                        <div
                          role="listbox"
                          aria-label="انتخاب فصل"
                          className="animate-overlay fixed inset-x-3 top-16 z-40 max-h-[70dvh] overflow-y-auto rounded-xl border border-line-strong bg-surface p-1 shadow-xl sm:absolute sm:inset-x-auto sm:start-0 sm:top-full sm:mt-2 sm:w-80 sm:max-h-[75vh]"
                        >
                          <div className="px-3 pb-1.5 pt-2 text-[11px] font-bold text-ink-4 sm:hidden">
                            انتخاب فصل دوره
                          </div>
                          {CURRICULUM_MODULES.map((mod) => {
                            const isActive = mod.id === activeModuleId;
                            const mastery = moduleMastery[mod.id] ?? 0;
                            return (
                              <button
                                key={mod.id}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onClick={() => {
                                  setIsSwitcherOpen(false);
                                  router.push(`/module/${mod.id}`);
                                }}
                                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start transition-colors ${
                                  isActive ? 'bg-accent-soft' : 'hover:bg-muted'
                                }`}
                              >
                                <span
                                  className={`flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                                    isActive
                                      ? 'bg-accent-solid text-white'
                                      : 'bg-muted text-ink-3'
                                  }`}
                                >
                                  {mastery >= 100 ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : (
                                    mod.numberLabel
                                      .replace(/^بخش\s*/, '')
                                      .replace(/\s*\(.*\)$/, '')
                                      .trim()
                                  )}
                                </span>
                                <span
                                  className={`min-w-0 flex-1 truncate text-xs sm:text-[13px] ${
                                    isActive
                                      ? 'font-bold text-accent-deep dark:text-accent'
                                      : 'font-medium text-ink-2'
                                  }`}
                                >
                                  {mod.shortTitle.replace(/^\d+\.\s*/, '')}
                                </span>
                                <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink-4">
                                  {faNum(mastery)}٪
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </li>
              )}
            </ol>
          </nav>

          {/* End: desktop utility bar (md+) */}
          <div className="hidden shrink-0 items-center gap-1 md:flex">
            <PWAInstallButton variant="icon" />

            <button
              type="button"
              onClick={handleToggleDarkMode}
              aria-label="تغییر حالت تاریک و روشن"
              title="حالت شب برای مطالعه در نور کم"
              data-testid="theme-toggle-button"
              className={toolButtonClass}
            >
              <Sun className="hidden h-4.5 w-4.5 text-warn dark:block" />
              <Moon className="block h-4.5 w-4.5 text-accent dark:hidden" />
            </button>

            <Link
              href="/exams"
              aria-label="بانک امتحانات"
              title="بانک امتحانات با حل کامل"
              className={`${toolButtonClass} ${
                pathname === '/exams' ? 'bg-accent-soft text-accent-deep dark:text-accent' : ''
              }`}
            >
              <GraduationCap className="h-4.5 w-4.5" />
            </Link>

            <button
              type="button"
              onClick={onOpenFormulas}
              aria-label="بانک فرمول‌ها"
              title="بانک فرمول‌ها و قضایا"
              className={toolButtonClass}
            >
              <BookMarked className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={onOpenPdf}
              aria-label="مشاهده جزوه PDF"
              title="جزوه اصلی (PDF)"
              className={toolButtonClass}
            >
              <FileText className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={onToggleScratchpad}
              aria-label="تخته یادداشت"
              title="تخته یادداشت و محاسبات دستی"
              className={toolButtonClass}
            >
              <PenTool className="h-4.5 w-4.5" />
            </button>

            {pathname !== '/assistant' && (
              <button
                type="button"
                onClick={onOpenAI}
                aria-label="دستیار هوشمند"
                title="دستیار هوشمند پرسش و پاسخ"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-solid text-white transition-colors hover:bg-accent-deep"
              >
                <Bot className="h-4.5 w-4.5" />
              </button>
            )}
          </div>

          {/* End: mobile compact actions (<md) — at most 2 buttons so header stays breathable */}
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            {pathname !== '/assistant' && (
              <button
                type="button"
                onClick={onOpenAI}
                aria-label="دستیار هوشمند"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-solid text-white transition-colors hover:bg-accent-deep"
              >
                <Bot className="h-4.5 w-4.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="باز کردن منو و ابزارها"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-tools-drawer"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-panel text-ink-2 transition-colors hover:bg-muted"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile tools & navigation drawer */}
      {isMobileMenuOpen && (
        <div
          id="mobile-tools-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="منو و ابزارهای مطالعه"
          className="fixed inset-0 z-50 md:hidden"
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="بستن منو"
            onClick={() => setIsMobileMenuOpen(false)}
            className="animate-backdrop absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
          />

          {/* Slide-over panel (anchored to end edge in RTL -> left side) */}
          <div className="animate-overlay absolute inset-y-0 end-0 flex w-80 max-w-[88vw] flex-col border-s border-line-strong bg-surface shadow-2xl">
            {/* Drawer header */}
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-solid text-white">
                  <Sigma className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-bold text-ink">منو و ابزارها</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="بستن منو"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {/* Primary destinations */}
              <div className="space-y-1">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    pathname === '/'
                      ? 'bg-accent-soft text-accent-deep dark:text-accent'
                      : 'text-ink-2 hover:bg-muted'
                  }`}
                >
                  <Home className="h-4.5 w-4.5 shrink-0 text-accent" />
                  نقشه دوره
                </Link>
                <Link
                  href="/exams"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    pathname === '/exams'
                      ? 'bg-accent-soft text-accent-deep dark:text-accent'
                      : 'text-ink-2 hover:bg-muted'
                  }`}
                >
                  <GraduationCap className="h-4.5 w-4.5 shrink-0 text-accent" />
                  بانک امتحانات با حل کامل
                </Link>
                <Link
                  href="/flashcards"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    pathname === '/flashcards'
                      ? 'bg-accent-soft text-accent-deep dark:text-accent'
                      : 'text-ink-2 hover:bg-muted'
                  }`}
                >
                  <Layers className="h-4.5 w-4.5 shrink-0 text-accent" />
                  فلش‌کارت فرمول‌ها و قضایا
                </Link>
                <Link
                  href="/formulas"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    pathname === '/formulas'
                      ? 'bg-accent-soft text-accent-deep dark:text-accent'
                      : 'text-ink-2 hover:bg-muted'
                  }`}
                >
                  <FileSpreadsheet className="h-4.5 w-4.5 shrink-0 text-accent" />
                  برگه فرمول قابل چاپ
                </Link>
                <Link
                  href="/assistant"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    pathname === '/assistant'
                      ? 'bg-accent-soft text-accent-deep dark:text-accent'
                      : 'text-ink-2 hover:bg-muted'
                  }`}
                >
                  <Bot className="h-4.5 w-4.5 shrink-0 text-accent" />
                  دستیار هوشمند (صفحه کامل)
                </Link>
              </div>

              <div className="mt-3">
                <PWAInstallButton
                  variant="menu"
                  onAction={() => setIsMobileMenuOpen(false)}
                />
              </div>

              {/* Study tools */}
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-1.5 px-3 text-[11px] font-bold text-ink-4">
                  ابزارهای مطالعه
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => closeMenuAndRun(onOpenFormulas)}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium text-ink-2 transition-colors hover:bg-muted"
                  >
                    <BookMarked className="h-4.5 w-4.5 shrink-0 text-ink-3" />
                    بانک فرمول‌ها و قضایا
                  </button>
                  <button
                    type="button"
                    onClick={() => closeMenuAndRun(onOpenPdf)}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium text-ink-2 transition-colors hover:bg-muted"
                  >
                    <FileText className="h-4.5 w-4.5 shrink-0 text-ink-3" />
                    مشاهده جزوه اصلی (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => closeMenuAndRun(onToggleScratchpad)}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium text-ink-2 transition-colors hover:bg-muted"
                  >
                    <PenTool className="h-4.5 w-4.5 shrink-0 text-ink-3" />
                    تخته یادداشت و حل دستی
                  </button>
                  <button
                    type="button"
                    onClick={() => closeMenuAndRun(handleToggleDarkMode)}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium text-ink-2 transition-colors hover:bg-muted"
                  >
                    <Sun className="hidden h-4.5 w-4.5 shrink-0 text-warn dark:block" />
                    <Moon className="block h-4.5 w-4.5 shrink-0 text-accent dark:hidden" />
                    <span className="dark:hidden">تغییر به حالت شب</span>
                    <span className="hidden dark:inline">تغییر به حالت روز</span>
                  </button>
                </div>
              </div>

              {/* Chapters quick jump */}
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-1.5 px-3 text-[11px] font-bold text-ink-4">
                  فصل‌های دوره
                </div>
                <div className="space-y-0.5">
                  {CURRICULUM_MODULES.map((mod) => {
                    const isActive = mod.id === activeModuleId;
                    const mastery = moduleMastery[mod.id] ?? 0;
                    return (
                      <Link
                        key={mod.id}
                        href={`/module/${mod.id}`}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs transition-colors ${
                          isActive
                            ? 'bg-accent-soft font-bold text-accent-deep dark:text-accent'
                            : 'text-ink-2 hover:bg-muted'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                            isActive
                              ? 'bg-accent-solid text-white'
                              : 'bg-muted text-ink-3'
                          }`}
                        >
                          {mastery >= 100 ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            mod.numberLabel
                              .replace(/^بخش\s*/, '')
                              .replace(/\s*\(.*\)$/, '')
                              .trim()
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {mod.shortTitle.replace(/^\d+\.\s*/, '')}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-ink-4">
                          {faNum(mastery)}٪
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* About */}
              <div className="mt-4 border-t border-line pt-3">
                <Link
                  href="/about"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-ink-3 transition-colors hover:bg-muted hover:text-ink"
                >
                  <Info className="h-4 w-4 shrink-0" />
                  درباره سازنده و گیت‌هاب
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

