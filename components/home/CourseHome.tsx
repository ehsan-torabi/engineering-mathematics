'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookMarked,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  FileSpreadsheet,
  GraduationCap,
  HardDrive,
  Landmark,
  Layers,
  PenLine,
  Play,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import PWAInstallButton from '@/components/pwa/PWAInstallButton';
import { CURRICULUM_MODULES, MODULE_ENRICHMENT } from '@/lib/curriculum-data';
import { EXAM_PAPERS, TOTAL_EXAM_QUESTIONS } from '@/lib/exams';
import { useStudyProgress } from '@/lib/study-progress-context';
import { useCourseTools } from '@/components/shell/AppChrome';
import {
  resolveBookmarkItems,
  searchCourseCatalog,
  type SearchResultKind,
} from '@/lib/course-search';
import MathFormula, { MathText } from '@/components/MathFormula';
import { faNum } from '@/lib/persian-digits';

const SEARCH_KIND_TABS: { id: SearchResultKind | 'all'; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'lesson', label: 'درس‌نامه' },
  { id: 'formula', label: 'فرمول' },
  { id: 'example', label: 'مثال' },
  { id: 'exam', label: 'امتحان' },
];

function kindBadgeLabel(kind: SearchResultKind): string {
  switch (kind) {
    case 'lesson':
      return 'درس‌نامه';
    case 'formula':
      return 'فرمول';
    case 'example':
      return 'مثال';
    case 'exam':
      return 'امتحان';
  }
}

/**
 * Course map — the home surface. Answers one question first («where do I
 * continue?»), adds instant course-wide search + active recall shortcuts
 * (timed mock exam, review mistakes, bookmarks, JSON backup), and then shows
 * the whole course as a calm, scannable list.
 */
export default function CourseHome() {
  const router = useRouter();
  const {
    courseProgress,
    bookmarks,
    toggleBookmark,
    examHistory,
  } = useStudyProgress();
  const { openExam, openFormulas, openBackup } = useCourseTools();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchKind, setSearchKind] = useState<SearchResultKind | 'all'>('all');
  const [copiedFormulaId, setCopiedFormulaId] = useState<string | null>(null);
  const [showBookmarks, setShowBookmarks] = useState(false);

  const searchResults = useMemo(
    () =>
      searchQuery.trim()
        ? searchCourseCatalog(searchQuery, { kind: searchKind, limit: 20 })
        : [],
    [searchQuery, searchKind]
  );

  const resolvedBookmarks = useMemo(
    () => resolveBookmarkItems(bookmarks),
    [bookmarks]
  );

  const openModule = (moduleId: string, subtopicIndex?: number) => {
    router.push(
      subtopicIndex
        ? `/module/${moduleId}/lesson/${subtopicIndex + 1}`
        : `/module/${moduleId}`
    );
  };

  const handleCopyLatex = (id: string, formula: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(formula).catch(() => {});
    }
    setCopiedFormulaId(id);
    window.setTimeout(() => {
      setCopiedFormulaId((prev) => (prev === id ? null : prev));
    }, 1600);
  };

  const next = courseProgress.recommendedNextAction;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Course identity */}
      <div className="mb-5 sm:mb-6">
        <h1 className="text-xl font-bold leading-9 text-ink sm:text-2xl sm:leading-10">
          آزمایشگاه تعاملی ریاضیات مهندسی
        </h1>
        <p className="mt-1 text-sm leading-7 text-ink-3">
          آنالیز فوریه، اشتورم-لیوویل و معادله گرما · مقطع کارشناسی
        </p>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-accent-solid transition-[width] duration-500"
              style={{ width: `${courseProgress.overallMasteryPercent}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-bold tabular-nums text-ink-2">
            تسلط کل {faNum(courseProgress.overallMasteryPercent)}٪
          </span>
        </div>

        <div className="mt-3 empty:hidden">
          <PWAInstallButton variant="pill" />
        </div>
      </div>

      {/* Course-wide live search bar */}
      <section aria-label="جستجو در کل دوره" className="mb-5 sm:mb-6">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در درس‌نامه‌ها، فرمول‌ها، مثال‌ها و امتحانات…"
            aria-label="جستجو در کل دوره"
            className="min-h-[46px] w-full rounded-xl border border-line-strong bg-surface py-2.5 pe-10 ps-10 text-base text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-accent sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="پاک کردن جستجو"
              className="absolute end-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-4 hover:bg-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {searchQuery.trim().length > 0 && (
          <div className="animate-rise mt-2.5 overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-line bg-panel px-3 py-2">
              {SEARCH_KIND_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSearchKind(tab.id)}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    searchKind === tab.id
                      ? 'bg-accent-solid text-white'
                      : 'bg-surface text-ink-3 hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <span className="ms-auto shrink-0 ps-2 text-[11px] tabular-nums text-ink-4">
                {faNum(searchResults.length)} نتیجه
              </span>
            </div>

            {searchResults.length === 0 ? (
              <p className="p-5 text-center text-xs text-ink-3">
                نتیجه‌ای برای «{searchQuery.trim()}» پیدا نشد.
              </p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
                {searchResults.map((res) => (
                  <li key={res.id} className="p-3 transition-colors hover:bg-panel/80">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={res.href} className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-4">
                          <span className="rounded bg-accent-soft px-1.5 py-0.5 font-bold text-accent-deep dark:text-accent">
                            {kindBadgeLabel(res.kind)}
                          </span>
                          <span className="truncate">{res.subtitle}</span>
                        </div>
                        <div className="mt-1 line-clamp-2 text-xs font-bold leading-6 text-ink sm:text-[13px]">
                          <MathText text={res.title} />
                        </div>
                        {res.formula && (
                          <div className="mt-1.5 overflow-x-auto rounded-lg border border-line bg-paper px-2.5 py-1">
                            <MathFormula formula={res.formula} block={false} />
                          </div>
                        )}
                      </Link>
                      {res.kind === 'formula' && res.formula && (
                        <button
                          type="button"
                          onClick={() => handleCopyLatex(res.id, res.formula!)}
                          aria-label="کپی کد LaTeX"
                          className="flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-line bg-paper px-2 py-1 text-[11px] font-semibold text-ink-3 hover:border-accent hover:text-accent"
                        >
                          {copiedFormulaId === res.id ? (
                            <Check className="h-3.5 w-3.5 text-ok" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          LaTeX
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Continue card — the single primary action on this screen */}
      <button
        type="button"
        onClick={() => openModule(next.moduleId, next.subtopicIndex)}
        className="group mb-4 flex w-full flex-col items-stretch gap-3 rounded-xl border border-accent-line bg-accent-soft p-4 text-start transition-colors hover:bg-accent-tint sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-accent-deep dark:text-accent">
            ادامه مطالعه · {next.moduleNumberLabel}
          </div>
          <div className="mt-1 line-clamp-2 text-[15px] font-bold leading-7 text-ink sm:truncate sm:text-base">
            <MathText text={next.title} />
          </div>
        </div>
        <span className="flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2.5 text-sm font-bold text-white transition-transform group-hover:-translate-x-0.5 sm:justify-start">
          <Play className="h-4 w-4" />
          ادامه بده
        </span>
      </button>

      {/* Active recall quick strip */}
      <div className="mb-7 grid grid-cols-1 gap-2 sm:mb-9 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => openExam('timed')}
          className="flex min-h-[58px] items-center gap-3 rounded-xl border border-line bg-surface p-3.5 text-start transition-colors hover:border-accent-line hover:bg-accent-soft/40"
        >
          <Clock className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-xs font-bold text-ink">آزمون زمان‌دار</span>
            <span className="block text-[11px] text-ink-3">
              {examHistory.length > 0
                ? `${faNum(examHistory.length)} سابقه · آخرین ${faNum(examHistory[0].scorePercent)}٪`
                : 'شبیه‌ساز با تاریخچه نمره'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => openExam('mistakes')}
          className="flex min-h-[58px] items-center gap-3 rounded-xl border border-line bg-surface p-3.5 text-start transition-colors hover:border-warn-line hover:bg-warn-soft/50"
        >
          <AlertTriangle
            className={`h-5 w-5 shrink-0 ${
              courseProgress.wrongQuestionsCount > 0 ? 'text-warn' : 'text-ink-4'
            }`}
          />
          <span className="min-w-0">
            <span className="block text-xs font-bold text-ink">مرور اشتباهات</span>
            <span className="block text-[11px] text-ink-3">
              {courseProgress.wrongQuestionsCount > 0
                ? `${faNum(courseProgress.wrongQuestionsCount)} سؤال برای تلاش دوباره`
                : 'فعلاً اشتباهی ثبت نشده'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowBookmarks((v) => !v)}
          aria-expanded={showBookmarks}
          className={`flex min-h-[58px] items-center gap-3 rounded-xl border p-3.5 text-start transition-colors ${
            showBookmarks
              ? 'border-warn-line bg-warn-soft'
              : 'border-line bg-surface hover:border-warn-line hover:bg-warn-soft/40'
          }`}
        >
          <Bookmark
            className={`h-5 w-5 shrink-0 ${
              resolvedBookmarks.length > 0
                ? 'fill-warn text-warn'
                : 'text-ink-4'
            }`}
          />
          <span className="min-w-0">
            <span className="block text-xs font-bold text-ink">نشان‌شده‌ها</span>
            <span className="block text-[11px] text-ink-3">
              {resolvedBookmarks.length > 0
                ? `${faNum(resolvedBookmarks.length)} مورد ذخیره‌شده`
                : 'درس‌نامه، مثال یا سؤال'}
            </span>
          </span>
        </button>
      </div>

      {/* Expandable bookmarks drawer */}
      {showBookmarks && (
        <section
          aria-label="نشان‌شده‌های من"
          className="animate-rise mb-8 rounded-xl border border-warn-line bg-surface p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Bookmark className="h-4 w-4 fill-warn text-warn" />
              نشان‌شده‌های من ({faNum(resolvedBookmarks.length)})
            </h2>
            <button
              type="button"
              onClick={() => setShowBookmarks(false)}
              className="text-xs font-semibold text-ink-4 hover:text-ink"
            >
              بستن
            </button>
          </div>
          {resolvedBookmarks.length === 0 ? (
            <p className="py-3 text-center text-xs leading-6 text-ink-3">
              روی آیکون نشان در درس‌نامه‌ها، مسائل حل‌شده یا سؤال‌های بانک امتحانات بزن تا برای مرور شب امتحان اینجا جمع شوند.
            </p>
          ) : (
            <ul className="space-y-2">
              {resolvedBookmarks.map((item) => {
                const Icon =
                  item.kind === 'lesson'
                    ? BookOpen
                    : item.kind === 'example'
                      ? PenLine
                      : GraduationCap;
                return (
                  <li
                    key={item.key}
                    className="flex items-center gap-2.5 rounded-lg border border-line bg-panel p-2.5"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-accent" />
                    <Link href={item.href} className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-ink hover:text-accent-deep dark:hover:text-accent">
                        <MathText text={item.title} />
                      </span>
                      <span className="block truncate text-[11px] text-ink-4">
                        {item.subtitle}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.key)}
                      aria-label="حذف از نشان‌شده‌ها"
                      title="حذف از نشان‌شده‌ها"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-4 hover:bg-muted hover:text-danger-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Module list */}
      <h2 className="mb-3 text-sm font-bold text-ink-3">فصل‌های دوره</h2>
      <div className="space-y-2.5 sm:space-y-2">
        {CURRICULUM_MODULES.map((mod, idx) => {
          const summary = courseProgress.moduleSummaries[idx];
          const isComplete = summary.masteryPercent >= 100;
          const isUntouched = summary.statusLabel === 'شروع‌نشده';

          return (
            <Link
              key={mod.id}
              href={`/module/${mod.id}`}
              style={{ animationDelay: `${Math.min(idx * 40, 280)}ms` }}
              className="animate-rise group flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-3.5 text-start transition-colors hover:border-line-strong sm:gap-4 sm:p-4"
            >
              {/* Number badge */}
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                  isComplete
                    ? 'bg-ok-soft text-ok-ink'
                    : isUntouched
                      ? 'bg-muted text-ink-4'
                      : 'bg-accent-soft text-accent-deep dark:text-accent'
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-5 w-5 text-ok" />
                ) : (
                  mod.numberLabel.replace(/^بخش\s*/, '').replace(/\s*\(.*\)$/, '')
                )}
              </span>

              {/* Title + phase stats */}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block text-sm font-bold leading-5 text-ink sm:truncate">
                  {mod.shortTitle.replace(/^\d+\.\s*/, '')}
                </span>
                <span className="mt-1 block text-xs leading-5 text-ink-3">
                  درس‌نامه {faNum(summary.completedSubtopicsCount)}/{faNum(summary.totalSubtopics)}
                  {' · '}
                  مثال {faNum(summary.completedExamplesCount)}/{faNum(summary.totalExamples)}
                  {' · '}
                  آزمون {faNum(summary.answeredQuestionsCount)}/{faNum(summary.totalQuestions)}
                </span>
                <span className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-muted">
                  <span
                    className={`block h-full rounded-full transition-[width] duration-500 ${
                      isComplete ? 'bg-ok' : 'bg-accent'
                    }`}
                    style={{ width: `${summary.masteryPercent}%` }}
                  />
                </span>
              </span>

              {/* Mastery + open */}
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-xs font-bold tabular-nums text-ink-2 sm:text-sm">
                  {faNum(summary.masteryPercent)}٪
                </span>
                <ArrowLeft className="h-4 w-4 text-ink-4 transition-transform group-hover:-translate-x-0.5 group-hover:text-accent" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Pioneers strip — the human side of the course */}
      <section
        aria-labelledby="pioneers-title"
        className="mt-10 rounded-xl border border-line bg-surface p-4"
      >
        <h3
          id="pioneers-title"
          className="mb-3 flex items-center gap-1.5 text-sm font-bold text-ink"
        >
          <Landmark className="h-4 w-4 text-accent" />
          پیشگامان این ریاضیات
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.values(MODULE_ENRICHMENT)
            .flatMap((e) => e.figures)
            .filter(
              (fig, idx, all) =>
                all.findIndex((f) => f.nameEn === fig.nameEn) === idx
            )
            .map((fig) => (
              <a
                key={fig.nameEn}
                href={fig.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-2.5 rounded-lg border border-line bg-panel p-2 transition-colors hover:border-accent-line hover:bg-accent-soft"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fig.portraitSrc}
                  alt={`تصویر ${fig.nameFa}`}
                  loading="lazy"
                  className="h-11 w-11 shrink-0 rounded-lg border border-line object-cover object-top"
                />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold text-ink group-hover:text-accent-deep dark:group-hover:text-accent">
                    {fig.nameFa}
                  </span>
                  <span className="block text-[10px] tabular-nums text-ink-4">
                    {fig.years}
                  </span>
                </span>
              </a>
            ))}
        </div>
      </section>

      {/* Course-wide tools */}
      <div className="mt-10 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Link
          href="/exams"
          className="flex items-center gap-3 rounded-xl border border-accent-line bg-accent-soft p-4 text-start transition-colors hover:bg-accent-tint"
        >
          <GraduationCap className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">بانک امتحانات</span>
            <span className="block text-xs text-ink-3">
              {faNum(EXAM_PAPERS.length)} برگه · {faNum(TOTAL_EXAM_QUESTIONS)} سؤال با حل کامل
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => openExam('practice')}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
        >
          <Award className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">آزمون جامع</span>
            <span className="block text-xs text-ink-3">
              {faNum(courseProgress.totalQuestions)} سوال · دقت فعلی{' '}
              {faNum(courseProgress.quizAccuracyPercent)}٪
            </span>
          </span>
        </button>

        <Link
          href="/formulas"
          className="flex items-center gap-3 rounded-xl border border-accent-line bg-accent-soft/60 p-4 text-start transition-colors hover:bg-accent-tint/70"
        >
          <FileSpreadsheet className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">برگه فرمول قابل چاپ</span>
            <span className="block text-xs text-ink-3">
              خروجی A4 فشرده و PDF شب امتحان
            </span>
          </span>
        </Link>

        <Link
          href="/flashcards"
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-accent-line hover:bg-accent-soft/40"
        >
          <Layers className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">فلش‌کارت فرمول‌ها</span>
            <span className="block text-xs text-ink-3">
              مرور فعال و امتیازدهی تسلط
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={openFormulas}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
        >
          <BookMarked className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">جستجوی سریع فرمول‌ها</span>
            <span className="block text-xs text-ink-3">
              جستجو میان همه قضایا و روابط
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={openBackup}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
        >
          <HardDrive className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">پشتیبان‌گیری محلی</span>
            <span className="block text-xs text-ink-3">
              خروجی پیشرفت و دست‌خط‌ها به‌صورت JSON
            </span>
          </span>
        </button>

        <Link
          href="/about"
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong sm:col-span-2"
        >
          <Cpu className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">درباره سازنده</span>
            <span className="block text-xs text-ink-3">
              ساخته‌شده به‌طور کامل با هوش مصنوعی · مشارکت در گیت‌هاب
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
