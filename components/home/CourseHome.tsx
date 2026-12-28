'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BookMarked,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Landmark,
  Play,
} from 'lucide-react';
import { CURRICULUM_MODULES, MODULE_ENRICHMENT } from '@/lib/curriculum-data';
import { EXAM_PAPERS, TOTAL_EXAM_QUESTIONS } from '@/lib/exams';
import { useStudyProgress } from '@/lib/study-progress-context';
import { useCourseTools } from '@/components/shell/AppChrome';
import { MathText } from '@/components/MathFormula';
import { faNum } from '@/lib/persian-digits';

/**
 * Course map — the home surface. Answers one question first («where do I
 * continue?») and then shows the whole course as a calm, scannable list.
 * This replaces the old roadmap modal: progress is the home, not a popup.
 * Module rows push real routes, so browser back/forward works natively.
 */
export default function CourseHome() {
  const router = useRouter();
  const { courseProgress } = useStudyProgress();
  const { openExam, openFormulas } = useCourseTools();

  const openModule = (moduleId: string, subtopicIndex?: number) => {
    router.push(
      subtopicIndex
        ? `/module/${moduleId}/lesson/${subtopicIndex + 1}`
        : `/module/${moduleId}`
    );
  };

  const next = courseProgress.recommendedNextAction;
  const nextModule = CURRICULUM_MODULES.find((m) => m.id === next.moduleId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Course identity */}
      <div className="mb-6 sm:mb-8">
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
      </div>

      {/* Continue card — the single primary action on this screen */}
      <button
        type="button"
        onClick={() => openModule(next.moduleId, next.subtopicIndex)}
        className="group mb-8 flex w-full flex-col items-stretch gap-3 rounded-xl border border-accent-line bg-accent-soft p-4 text-start transition-colors hover:bg-accent-tint sm:mb-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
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
          onClick={openExam}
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

        <button
          type="button"
          onClick={openFormulas}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
        >
          <BookMarked className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink">بانک فرمول‌ها</span>
            <span className="block text-xs text-ink-3">
              جستجو میان همه قضایا و روابط
            </span>
          </span>
        </button>

        <Link
          href="/about"
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 text-start transition-colors hover:border-line-strong"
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
