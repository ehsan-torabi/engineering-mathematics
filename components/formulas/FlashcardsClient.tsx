'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Layers,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { CURRICULUM_MODULES, type ModuleId } from '@/lib/curriculum-data';
import { extractAllFormulas, type ExamSelfRating } from '@/lib/study-engine';
import {
  FLASHCARD_RATINGS_STORAGE_KEY,
  filterFlashcards,
  normalizeFlashcardRatings,
  shuffleFlashcards,
  summarizeFlashcardRatings,
  type FlashcardFilterStatus,
} from '@/lib/flashcards';
import { getLessonHref } from '@/lib/course-search';
import MathFormula, { MathText } from '@/components/MathFormula';
import { faNum } from '@/lib/persian-digits';

const STATUS_TABS: { id: FlashcardFilterStatus; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'review', label: 'نیازمند مرور' },
  { id: 'hard', label: 'سخت' },
  { id: 'unseen', label: 'جدید' },
  { id: 'easy', label: 'تسلط‌یافته' },
];

export default function FlashcardsClient() {
  const allCards = useMemo(() => extractAllFormulas(CURRICULUM_MODULES), []);

  const [ratings, setRatings] = useState<Record<string, ExamSelfRating>>({});
  const [moduleFilter, setModuleFilter] = useState<ModuleId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<FlashcardFilterStatus>('all');
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(FLASHCARD_RATINGS_STORAGE_KEY);
        if (raw) {
          setRatings(normalizeFlashcardRatings(JSON.parse(raw)));
        }
      } catch {
        // Ignore storage read error
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const saveRating = useCallback(
    (cardId: string, rating: ExamSelfRating) => {
      setRatings((prev) => {
        const next = { ...prev, [cardId]: rating };
        try {
          window.localStorage.setItem(
            FLASHCARD_RATINGS_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // Ignore write error
        }
        return next;
      });
    },
    []
  );

  const deck = useMemo(() => {
    const filtered = filterFlashcards(
      allCards,
      ratings,
      moduleFilter,
      statusFilter
    );
    if (shuffleSeed === 0) return filtered;
    // Deterministic seeded LCG shuffle so toggling shuffle changes order predictably
    let s = shuffleSeed;
    const rng = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    return shuffleFlashcards(filtered, rng);
  }, [allCards, ratings, moduleFilter, statusFilter, shuffleSeed]);

  const safeIndex = deck.length === 0 ? 0 : Math.min(currentIndex, deck.length - 1);
  const activeCard = deck[safeIndex] ?? null;

  const summary = useMemo(
    () =>
      summarizeFlashcardRatings(
        moduleFilter === 'all'
          ? allCards
          : allCards.filter((c) => c.moduleId === moduleFilter),
        ratings
      ),
    [allCards, moduleFilter, ratings]
  );

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev + 1) % deck.length);
  }, [deck.length]);

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const handleRate = useCallback(
    (rating: ExamSelfRating) => {
      if (!activeCard) return;
      saveRating(activeCard.id, rating);
      setIsFlipped(false);
      setShowHint(false);
      setCurrentIndex((prev) =>
        deck.length > 0 ? (prev + 1) % deck.length : 0
      );
    },
    [activeCard, saveRating, deck.length]
  );

  // Keyboard shortcuts: Space flips, arrows move, 1/2/3 rate when flipped
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goPrev();
      } else if (isFlipped && e.key === '1') {
        handleRate('hard');
      } else if (isFlipped && e.key === '2') {
        handleRate('medium');
      } else if (isFlipped && e.key === '3') {
        handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFlipped, goNext, goPrev, handleRate]);

  const handleCopyLatex = (id: string, formula: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(formula).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const activeRating = activeCard ? ratings[activeCard.id] : undefined;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-9">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-accent">
            <Layers className="h-4 w-4" />
            یادآوری فعال (Active Recall)
          </div>
          <h1 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
            فلش‌کارت فرمول‌ها و قضایا
          </h1>
          <p className="mt-1 text-xs leading-6 text-ink-3 sm:text-sm">
            اول فرمول را در ذهنت بساز، بعد کارت را برگردان و میزان تسلطت را ثبت کن.
          </p>
        </div>

        <Link
          href="/formulas"
          className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-accent hover:text-accent-deep dark:hover:text-accent"
        >
          <FileSpreadsheet className="h-4 w-4 text-accent" />
          برگه فرمول قابل چاپ
        </Link>
      </div>

      {/* Mastery stats strip */}
      <div className="mb-5 grid grid-cols-4 gap-2">
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <div className="text-[11px] text-ink-4">تسلط</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-ok">
            {faNum(summary.masteryPercent)}٪
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <div className="text-[11px] text-ink-4">آسان</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-ink">
            {faNum(summary.easy)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <div className="text-[11px] text-ink-4">سخت</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-danger-ink">
            {faNum(summary.hard)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3 text-center">
          <div className="text-[11px] text-ink-4">جدید</div>
          <div className="mt-0.5 text-base font-bold tabular-nums text-ink-2">
            {faNum(summary.unseen)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 space-y-2.5 rounded-xl border border-line bg-surface p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="فیلتر فصل"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value as ModuleId | 'all');
              setCurrentIndex(0);
              setIsFlipped(false);
              setShowHint(false);
            }}
            className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-line-strong bg-panel px-3 py-1.5 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            <option value="all">همه فصل‌ها ({faNum(allCards.length)} کارت)</option>
            {CURRICULUM_MODULES.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.shortTitle}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setShuffleSeed(Date.now());
              setCurrentIndex(0);
              setIsFlipped(false);
              setShowHint(false);
            }}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-panel px-3 py-1.5 text-xs font-bold text-ink hover:border-accent hover:text-accent"
          >
            <Shuffle className="h-3.5 w-3.5" />
            بُر زدن
          </button>

          {shuffleSeed > 0 && (
            <button
              type="button"
              onClick={() => {
                setShuffleSeed(0);
                setCurrentIndex(0);
                setIsFlipped(false);
                setShowHint(false);
              }}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-3 hover:text-ink"
              title="بازگشت به ترتیب فصل"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setCurrentIndex(0);
                setIsFlipped(false);
                setShowHint(false);
              }}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-accent-solid text-white'
                  : 'bg-muted text-ink-3 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Flashcard Stage */}
      {!activeCard ? (
        <div className="rounded-xl border border-line bg-surface p-10 text-center">
          <p className="text-sm font-bold text-ink">
            کارتی با این فیلتر باقی نمانده است.
          </p>
          <p className="mt-1.5 text-xs text-ink-3">
            فیلتر وضعیت را روی «همه» بگذار یا فصل دیگری انتخاب کن.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setModuleFilter('all');
              setCurrentIndex(0);
            }}
            className="mt-4 min-h-[42px] rounded-xl bg-accent-solid px-4 py-2 text-xs font-bold text-white hover:bg-accent-deep"
          >
            نمایش همه کارت‌ها
          </button>
        </div>
      ) : (
        <div>
          {/* Counter & progress bar */}
          <div className="mb-2 flex items-center justify-between text-xs text-ink-3">
            <span className="font-bold tabular-nums">
              کارت {faNum(safeIndex + 1)} از {faNum(deck.length)}
            </span>
            <span className="hidden text-[11px] text-ink-4 sm:inline">
              Space: چرخش · فلش‌ها: جابه‌جایی · ۱/۲/۳: ارزیابی
            </span>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent-solid transition-[width] duration-300"
              style={{
                width: `${((safeIndex + 1) / Math.max(1, deck.length)) * 100}%`,
              }}
            />
          </div>

          {/* Interactive Card */}
          <div
            onClick={() => setIsFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={isFlipped ? 'بازگشت به روی کارت' : 'نمایش پاسخ فرمول'}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                setIsFlipped((f) => !f);
              }
            }}
            className={`animate-rise flex min-h-[290px] cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-colors sm:min-h-[320px] sm:p-7 ${
              isFlipped
                ? 'border-accent-line bg-surface shadow-sm'
                : 'border-line-strong bg-surface hover:border-accent-line'
            }`}
          >
            {/* Card meta header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5 text-ink-4">
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-bold text-accent-deep dark:text-accent">
                  {activeCard.moduleNumberLabel}
                </span>
                <span className="truncate font-medium text-ink-3">
                  <MathText text={activeCard.subtopicTitle} />
                </span>
              </div>

              {activeRating && (
                <span
                  className={`rounded-md px-2 py-0.5 font-bold ${
                    activeRating === 'easy'
                      ? 'bg-ok-soft text-ok-ink'
                      : activeRating === 'hard'
                        ? 'bg-danger-soft text-danger-ink'
                        : 'bg-warn-soft text-warn-ink'
                  }`}
                >
                  {activeRating === 'easy'
                    ? 'آسان'
                    : activeRating === 'hard'
                      ? 'سخت'
                      : 'متوسط'}
                </span>
              )}
            </div>

            {/* Card center content */}
            {!isFlipped ? (
              <div className="my-6 text-center">
                <h2 className="text-lg font-bold leading-8 text-ink sm:text-xl">
                  <MathText text={activeCard.label} />
                </h2>
                <p className="mt-3 text-xs text-ink-4">
                  رابطه یا قضیه بالا را در ذهنت بنویس، سپس برای دیدن پاسخ ضربه بزن.
                </p>
                {activeCard.note && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1 text-xs font-semibold text-ink-2 hover:border-accent hover:text-accent"
                    >
                      {showHint ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      {showHint ? 'مخفی کردن راهنما' : 'نمایش راهنمای کوتاه'}
                    </button>
                    {showHint && (
                      <p className="mx-auto mt-2.5 max-w-lg rounded-lg border border-line bg-panel p-3 text-xs leading-6 text-ink-3">
                        <MathText text={activeCard.note} />
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="my-5 space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 className="text-center text-sm font-bold text-ink-2">
                  <MathText text={activeCard.label} />
                </h2>
                <div className="overflow-x-auto rounded-xl border border-line bg-paper p-4">
                  <MathFormula formula={activeCard.formula} block />
                </div>
                {activeCard.note && (
                  <p className="rounded-lg border border-line bg-panel p-3 text-xs leading-6 text-ink-3">
                    <MathText text={activeCard.note} />
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyLatex(activeCard.id, activeCard.formula)}
                    className="flex min-h-[36px] items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 py-1 text-xs font-semibold text-ink-2 hover:border-accent hover:text-accent"
                  >
                    {copiedId === activeCard.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-ok" />
                        کپی شد
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        کپی LaTeX
                      </>
                    )}
                  </button>
                  <Link
                    href={getLessonHref(activeCard.moduleId, activeCard.subtopicIndex)}
                    className="flex min-h-[36px] items-center gap-1 rounded-lg bg-accent-soft px-3 py-1 text-xs font-bold text-accent-deep hover:bg-accent-tint dark:text-accent"
                  >
                    باز کردن درس‌نامه
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Footer prompt */}
            <div className="text-center text-[11px] font-medium text-ink-4">
              {isFlipped ? 'میزان تسلط خود را در پایین ثبت کن' : 'برای دیدن پاسخ ضربه بزن'}
            </div>
          </div>

          {/* Controls: Flip / Rating / Prev-Next */}
          <div className="mt-4 flex flex-col gap-3">
            {isFlipped ? (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRate('hard')}
                  className="min-h-[48px] rounded-xl border border-danger-line bg-danger-soft px-3 py-2 text-xs font-bold text-danger-ink hover:bg-danger-tint sm:text-sm"
                >
                  سخت (۱)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('medium')}
                  className="min-h-[48px] rounded-xl border border-warn-line bg-warn-soft px-3 py-2 text-xs font-bold text-warn-ink hover:bg-warn-tint sm:text-sm"
                >
                  متوسط (۲)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('easy')}
                  className="min-h-[48px] rounded-xl border border-ok-line bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink hover:bg-ok-tint sm:text-sm"
                >
                  آسان (۳)
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="min-h-[48px] w-full rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-deep"
              >
                نمایش پاسخ فرمول
              </button>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:bg-muted"
              >
                <ArrowRight className="h-4 w-4" />
                قبلی
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:bg-muted"
              >
                بعدی
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
