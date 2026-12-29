'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CURRICULUM_MODULES, ModuleId } from '@/lib/curriculum-data';
import {
  StudyProgressState,
  MockExamAttempt,
  ExamQuestionEntry,
  getExamQuestions,
  getWrongQuizQuestions,
  evaluateExamResults,
  buildMockExamQuestions,
  formatDurationFa,
} from '@/lib/study-engine';
import MathFormula, { MathText } from '@/components/MathFormula';
import Modal from '@/components/ui/Modal';
import { faNum } from '@/lib/persian-digits';
import {
  Award,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowUpLeft,
  Clock,
  Flag,
  History,
  Pause,
  Play,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';

export type ExamModalTab = 'practice' | 'timed' | 'mistakes';

interface ExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ExamModalTab;
  onTabChange: (tab: ExamModalTab) => void;
  progressState: StudyProgressState;
  examHistory: MockExamAttempt[];
  onSelectQuizAnswer: (questionId: string, optionIdx: number) => void;
  onClearQuizAnswer: (questionId: string) => void;
  onResetQuizAnswers: (moduleFilter: ModuleId | 'all') => void;
  onRecordExamAttempt: (attempt: MockExamAttempt) => void;
  onClearExamHistory: () => void;
}

const QUESTION_COUNT_OPTIONS = [5, 10, 15, 0] as const; // 0 = all
const DURATION_OPTIONS_MIN = [10, 20, 30, 45] as const;

function moduleLabelFor(filter: ModuleId | 'all'): string {
  if (filter === 'all') {
    return `کل دوره (${faNum(CURRICULUM_MODULES.length)} فصل)`;
  }
  const mod = CURRICULUM_MODULES.find((m) => m.id === filter);
  return mod ? mod.shortTitle : filter;
}

function formatDateFa(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * Comprehensive exam center with three modes:
 * 1. Practice — full diagnostic quiz synced with per-module quizzes.
 * 2. Timed Mock Exam — shuffled exam with countdown timer, review flags,
 *    deferred grading, and persisted score history.
 * 3. Review Mistakes — focused queue of incorrectly answered quiz questions
 *    with single-question retry.
 */
export default function ExamModal({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  progressState,
  examHistory,
  onSelectQuizAnswer,
  onClearQuizAnswer,
  onResetQuizAnswers,
  onRecordExamAttempt,
  onClearExamHistory,
}: ExamModalProps) {
  const router = useRouter();
  const [examModuleFilter, setExamModuleFilter] = useState<ModuleId | 'all'>('all');

  // ── Timed mock exam state ──
  const [timedCount, setTimedCount] = useState<number>(10);
  const [timedDurationMin, setTimedDurationMin] = useState<number>(20);
  const [timedPhase, setTimedPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [timedQuestions, setTimedQuestions] = useState<ExamQuestionEntry[]>([]);
  const [timedAnswers, setTimedAnswers] = useState<Record<string, number>>({});
  const [timedFlags, setTimedFlags] = useState<Set<string>>(new Set());
  const [timedIdx, setTimedIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [totalDurationSec, setTotalDurationSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<MockExamAttempt | null>(null);
  const [showOnlyWrongInResult, setShowOnlyWrongInResult] = useState(false);

  const examQuestions = useMemo(
    () => getExamQuestions(examModuleFilter, CURRICULUM_MODULES),
    [examModuleFilter]
  );

  const wrongQuestions = useMemo(
    () =>
      getWrongQuizQuestions(
        progressState.quizAnswers,
        examModuleFilter,
        CURRICULUM_MODULES
      ),
    [progressState.quizAnswers, examModuleFilter]
  );

  const allWrongCount = useMemo(
    () =>
      getWrongQuizQuestions(progressState.quizAnswers, 'all', CURRICULUM_MODULES)
        .length,
    [progressState.quizAnswers]
  );

  const examEvaluation = useMemo(
    () =>
      evaluateExamResults(
        progressState.quizAnswers,
        examModuleFilter,
        CURRICULUM_MODULES
      ),
    [progressState.quizAnswers, examModuleFilter]
  );

  const finalizeTimedExam = useCallback(
    (forcedRemaining?: number) => {
      const rem = forcedRemaining ?? remainingSec;
      const elapsed = Math.max(0, totalDurationSec - rem);
      let correctCount = 0;
      let wrongCount = 0;
      const wrongIds: string[] = [];

      for (const q of timedQuestions) {
        const choice = timedAnswers[q.id];
        if (choice === undefined) continue;
        if (choice === q.correctIndex) {
          correctCount += 1;
        } else {
          wrongCount += 1;
          wrongIds.push(q.id);
        }
      }
      const unansweredCount = timedQuestions.length - correctCount - wrongCount;
      const scorePercent =
        timedQuestions.length > 0
          ? Math.round((correctCount / timedQuestions.length) * 100)
          : 0;

      const attempt: MockExamAttempt = {
        id: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dateIso: new Date().toISOString(),
        moduleFilter: examModuleFilter,
        questionCount: timedQuestions.length,
        durationSeconds: totalDurationSec,
        elapsedSeconds: elapsed,
        correctCount,
        wrongCount,
        unansweredCount,
        scorePercent,
        questionIds: timedQuestions.map((q) => q.id),
        answers: { ...timedAnswers },
        wrongQuestionIds: wrongIds,
      };

      onRecordExamAttempt(attempt);
      setLastAttempt(attempt);
      setShowOnlyWrongInResult(false);
      setIsPaused(false);
      setTimedPhase('result');
    },
    [
      remainingSec,
      totalDurationSec,
      timedQuestions,
      timedAnswers,
      examModuleFilter,
      onRecordExamAttempt,
    ]
  );

  const finalizeRef = useRef(finalizeTimedExam);
  useEffect(() => {
    finalizeRef.current = finalizeTimedExam;
  }, [finalizeTimedExam]);

  // Countdown tick while running and modal is open; auto-submit inside the
  // interval callback when time expires to avoid cascading effect updates.
  useEffect(() => {
    if (!isOpen || activeTab !== 'timed' || timedPhase !== 'running' || isPaused) {
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => finalizeRef.current(0), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, activeTab, timedPhase, isPaused]);

  const startTimedExam = () => {
    const picked = buildMockExamQuestions(
      examModuleFilter,
      timedCount,
      CURRICULUM_MODULES
    );
    if (picked.length === 0) return;
    const dur = timedDurationMin * 60;
    setTimedQuestions(picked);
    setTimedAnswers({});
    setTimedFlags(new Set());
    setTimedIdx(0);
    setTotalDurationSec(dur);
    setRemainingSec(dur);
    setIsPaused(false);
    setLastAttempt(null);
    setTimedPhase('running');
  };

  const toggleFlag = (qId: string) => {
    setTimedFlags((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const activeTimedQuestion = timedQuestions[timedIdx];
  const timedAnsweredCount = timedQuestions.filter(
    (q) => timedAnswers[q.id] !== undefined
  ).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="مرکز آزمون و مرور"
      title="آزمون جامع و مرور فعال"
      description={`پوشش کامل تمام ${faNum(CURRICULUM_MODULES.length)} فصل دوره · تمرین، شبیه‌ساز زمان‌دار و مرور اشتباهات`}
      icon={<Award className="h-5 w-5" />}
      widthClass="max-w-3xl"
    >
      {/* Top tab switcher */}
      <div
        role="tablist"
        aria-label="حالت آزمون"
        className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
      >
        {(
          [
            { id: 'practice' as const, label: 'تمرین جامع', icon: Award },
            { id: 'timed' as const, label: 'آزمون زمان‌دار', icon: Clock },
            {
              id: 'mistakes' as const,
              label: `اشتباهات (${faNum(allWrongCount)})`,
              icon: AlertTriangle,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-bold transition-colors sm:text-xs ${
                isActive
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-3 hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Shared chapter filter (hidden during active timed run) */}
      {!(activeTab === 'timed' && timedPhase === 'running') && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <select
            value={examModuleFilter}
            onChange={(e) => setExamModuleFilter(e.target.value as ModuleId | 'all')}
            aria-label="فیلتر فصل آزمون"
            className="min-h-[40px] rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink outline-none transition-colors focus:border-accent"
          >
            <option value="all">
              آزمون جامع کل درس ({faNum(CURRICULUM_MODULES.length)} فصل)
            </option>
            {CURRICULUM_MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                فقط {m.shortTitle}
              </option>
            ))}
          </select>

          {activeTab === 'practice' && (
            <button
              type="button"
              onClick={() => onResetQuizAnswers(examModuleFilter)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink-3 transition-colors hover:border-danger hover:text-danger"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              پاک کردن پاسخ‌ها
            </button>
          )}
        </div>
      )}

      {/* ─────────────── TAB 1: PRACTICE ─────────────── */}
      {activeTab === 'practice' && (
        <>
          <div className="mb-5 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div>
                <div className="text-[11px] text-ink-4">نمره کل</div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-accent">
                    {faNum(examEvaluation.scorePercent)}٪
                  </span>
                  <span className="text-xs font-semibold text-ink-2">
                    {examEvaluation.gradeLabelFa}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-4">پاسخ صحیح</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-ink">
                  {faNum(examEvaluation.correctCount)} از{' '}
                  {faNum(examEvaluation.totalQuestions)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-4">نادرست / بی‌پاسخ</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-ink">
                  {faNum(examEvaluation.wrongCount)} /{' '}
                  {faNum(examEvaluation.unansweredCount)}
                </div>
              </div>
            </div>

            {(examEvaluation.strongModules.length > 0 ||
              examEvaluation.weakModules.length > 0) && (
              <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs leading-6">
                {examEvaluation.strongModules.length > 0 && (
                  <p>
                    <span className="font-bold text-ok">فصول مسلط: </span>
                    <span className="text-ink-2">
                      {examEvaluation.strongModules.join(' · ')}
                    </span>
                  </p>
                )}
                {examEvaluation.weakModules.length > 0 && (
                  <p>
                    <span className="font-bold text-warn">نیازمند مرور: </span>
                    <span className="text-ink-2">
                      {examEvaluation.weakModules.join(' · ')}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {examQuestions.map((q, idx) => {
              const userChoice = progressState.quizAnswers[q.id];
              const isAnswered = userChoice !== undefined;
              const isCorrect = userChoice === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-line bg-surface p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-ink-4">
                    <span className="font-bold text-accent">
                      سوال {faNum(idx + 1)} · {q.moduleNumberLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      {isAnswered && !isCorrect && (
                        <button
                          type="button"
                          onClick={() => onClearQuizAnswer(q.id)}
                          className="font-semibold text-warn-ink hover:underline"
                        >
                          تلاش دوباره
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          router.push(`/module/${q.moduleId}`);
                          onClose();
                        }}
                        className="flex items-center gap-1 font-semibold text-accent-deep hover:underline dark:text-accent"
                      >
                        مرور فصل
                        <ArrowUpLeft className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-semibold leading-8 text-ink">
                    <MathText text={q.question} />
                  </p>

                  {q.formula && (
                    <div className="mt-2">
                      <MathFormula formula={q.formula} block />
                    </div>
                  )}

                  <div className="mt-3 space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      let optionClass =
                        'border-line-strong bg-surface text-ink hover:border-accent';
                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          optionClass = 'border-ok bg-ok-soft text-ok-ink font-bold';
                        } else if (isSelected) {
                          optionClass =
                            'border-danger bg-danger-soft text-danger-ink';
                        } else {
                          optionClass = 'border-line bg-panel text-ink-4';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => onSelectQuizAnswer(q.id, optIdx)}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-3 overflow-x-auto rounded-lg border px-3.5 py-2.5 text-start text-xs transition-colors disabled:cursor-default ${optionClass}`}
                        >
                          <MathFormula formula={opt} block={false} />
                          {isAnswered && optIdx === q.correctIndex && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />
                          )}
                          {isAnswered &&
                            isSelected &&
                            optIdx !== q.correctIndex && (
                              <XCircle className="h-4 w-4 shrink-0 text-danger" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`animate-rise mt-3 rounded-lg border p-3 text-xs leading-6 ${
                        isCorrect
                          ? 'border-ok-line bg-ok-soft text-ok-ink'
                          : 'border-warn-line bg-warn-soft text-warn-ink'
                      }`}
                    >
                      <strong className="font-bold">
                        {isCorrect ? 'پاسخ صحیح است. ' : 'پاسخ نادرست است. '}
                      </strong>
                      <MathText text={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ─────────────── TAB 2: TIMED MOCK EXAM ─────────────── */}
      {activeTab === 'timed' && timedPhase === 'setup' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h3 className="text-sm font-bold text-ink">تنظیم آزمون شبیه‌ساز زمان‌دار</h3>
            <p className="mt-1 text-xs leading-6 text-ink-3">
              سؤال‌ها تصادفی انتخاب می‌شوند و تا پایان زمان یا ثبت نهایی، پاسخ صحیح نمایش داده نمی‌شود تا شرایط واقعی امتحان شبیه‌سازی شود.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-bold text-ink-2">تعداد سؤال</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {QUESTION_COUNT_OPTIONS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setTimedCount(cnt)}
                      className={`min-h-[40px] rounded-lg border text-xs font-bold transition-colors ${
                        timedCount === cnt
                          ? 'border-accent bg-accent-soft text-accent-deep dark:text-accent'
                          : 'border-line bg-panel text-ink-3 hover:border-line-strong'
                      }`}
                    >
                      {cnt === 0 ? `همه (${faNum(examQuestions.length)})` : faNum(cnt)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-ink-2">زمان آزمون (دقیقه)</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {DURATION_OPTIONS_MIN.map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setTimedDurationMin(min)}
                      className={`min-h-[40px] rounded-lg border text-xs font-bold transition-colors ${
                        timedDurationMin === min
                          ? 'border-accent bg-accent-soft text-accent-deep dark:text-accent'
                          : 'border-line bg-panel text-ink-3 hover:border-line-strong'
                      }`}
                    >
                      {faNum(min)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={examQuestions.length === 0}
              onClick={startTimedExam}
              className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-deep disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              شروع آزمون زمان‌دار
            </button>
          </div>

          {/* Attempt history */}
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <History className="h-4 w-4 text-accent" />
                تاریخچهٔ آزمون‌های زمان‌دار ({faNum(examHistory.length)})
              </div>
              {examHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearExamHistory}
                  className="flex items-center gap-1 text-[11px] font-semibold text-ink-4 hover:text-danger-ink"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  پاک کردن تاریخچه
                </button>
              )}
            </div>

            {examHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-4">
                هنوز آزمون زمان‌داری ثبت نکرده‌ای.
              </p>
            ) : (
              <div className="space-y-2">
                {examHistory.slice(0, 12).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-panel px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-ink">
                        {moduleLabelFor(attempt.moduleFilter)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-4">
                        {formatDateFa(attempt.dateIso)} · زمان مصرفی{' '}
                        <span className="tabular-nums">
                          {formatDurationFa(attempt.elapsedSeconds)}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] tabular-nums text-ink-3">
                        {faNum(attempt.correctCount)}/{faNum(attempt.questionCount)}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-bold tabular-nums ${
                          attempt.scorePercent >= 70
                            ? 'bg-ok-soft text-ok-ink'
                            : attempt.scorePercent >= 45
                              ? 'bg-warn-soft text-warn-ink'
                              : 'bg-danger-soft text-danger-ink'
                        }`}
                      >
                        {faNum(attempt.scorePercent)}٪
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'timed' && timedPhase === 'running' && activeTimedQuestion && (
        <div className="space-y-4">
          {/* Timer bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${
                  remainingSec <= 120
                    ? 'bg-danger-soft text-danger-ink'
                    : 'bg-accent-soft text-accent-deep dark:text-accent'
                }`}
              >
                <Clock className="h-4 w-4" />
                {formatDurationFa(remainingSec)}
              </span>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="flex min-h-[36px] items-center gap-1 rounded-lg border border-line-strong bg-panel px-2.5 py-1 text-xs font-bold text-ink-2 hover:border-accent"
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {isPaused ? 'ادامه' : 'توقف'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tabular-nums text-ink-3">
                {faNum(timedAnsweredCount)}/{faNum(timedQuestions.length)} پاسخ
              </span>
              <button
                type="button"
                onClick={() => finalizeTimedExam()}
                className="min-h-[36px] rounded-lg bg-ok px-3 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
              >
                ثبت نهایی آزمون
              </button>
            </div>
          </div>

          {/* Question rail */}
          <div className="flex flex-wrap items-center gap-1.5">
            {timedQuestions.map((q, idx) => {
              const answered = timedAnswers[q.id] !== undefined;
              const flagged = timedFlags.has(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setTimedIdx(idx)}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-md text-[11px] font-bold tabular-nums transition-colors ${
                    idx === timedIdx
                      ? 'bg-accent-solid text-white'
                      : answered
                        ? 'bg-ok-soft text-ok-ink'
                        : 'bg-muted text-ink-4 hover:bg-line'
                  }`}
                >
                  {faNum(idx + 1)}
                  {flagged && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border border-surface bg-warn"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {isPaused ? (
            <div className="rounded-xl border border-line bg-surface p-8 text-center">
              <Pause className="mx-auto h-8 w-8 text-accent" />
              <p className="mt-3 text-sm font-bold text-ink">آزمون متوقف شده است</p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white hover:bg-accent-deep"
              >
                <Play className="h-4 w-4" />
                ادامه آزمون
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-accent-deep dark:text-accent">
                  سؤال {faNum(timedIdx + 1)} از {faNum(timedQuestions.length)} ·{' '}
                  {activeTimedQuestion.moduleNumberLabel}
                </span>
                <button
                  type="button"
                  onClick={() => toggleFlag(activeTimedQuestion.id)}
                  className={`flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    timedFlags.has(activeTimedQuestion.id)
                      ? 'border-warn-line bg-warn-soft text-warn-ink'
                      : 'border-line bg-panel text-ink-3 hover:border-warn'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {timedFlags.has(activeTimedQuestion.id) ? 'علامت‌دار' : 'علامت مرور'}
                </button>
              </div>

              <p className="mt-3 text-[15px] font-semibold leading-8 text-ink">
                <MathText text={activeTimedQuestion.question} />
              </p>

              {activeTimedQuestion.formula && (
                <div className="mt-2">
                  <MathFormula formula={activeTimedQuestion.formula} block />
                </div>
              )}

              <div className="mt-4 space-y-2">
                {activeTimedQuestion.options.map((opt, optIdx) => {
                  const selected = timedAnswers[activeTimedQuestion.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setTimedAnswers((prev) => ({
                          ...prev,
                          [activeTimedQuestion.id]: optIdx,
                        }))
                      }
                      className={`flex min-h-[46px] w-full items-center justify-between gap-3 overflow-x-auto rounded-lg border px-4 py-2.5 text-start text-[13px] transition-colors ${
                        selected
                          ? 'border-accent bg-accent-soft font-bold text-accent-deep dark:text-accent'
                          : 'border-line-strong bg-surface text-ink hover:border-accent'
                      }`}
                    >
                      <MathFormula formula={opt} block={false} />
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={timedIdx === 0}
                  onClick={() => setTimedIdx((i) => Math.max(0, i - 1))}
                  className="flex min-h-[42px] items-center gap-1 rounded-lg border border-line bg-panel px-3.5 py-2 text-xs font-bold text-ink-2 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                  قبلی
                </button>
                <button
                  type="button"
                  disabled={timedIdx === timedQuestions.length - 1}
                  onClick={() =>
                    setTimedIdx((i) => Math.min(timedQuestions.length - 1, i + 1))
                  }
                  className="flex min-h-[42px] items-center gap-1 rounded-lg bg-accent-solid px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  بعدی
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'timed' && timedPhase === 'result' && lastAttempt && (
        <div className="space-y-4">
          <div className="rounded-xl border border-accent-line bg-accent-soft p-5 text-center">
            <div className="text-xs font-bold text-accent-deep dark:text-accent">
              نتیجهٔ آزمون زمان‌دار
            </div>
            <div className="mt-2 text-3xl font-bold tabular-nums text-ink">
              {faNum(lastAttempt.scorePercent)}٪
            </div>
            <p className="mt-1.5 text-xs text-ink-2">
              {faNum(lastAttempt.correctCount)} صحیح · {faNum(lastAttempt.wrongCount)}{' '}
              غلط · {faNum(lastAttempt.unansweredCount)} بی‌پاسخ · زمان{' '}
              <span className="tabular-nums">
                {formatDurationFa(lastAttempt.elapsedSeconds)}
              </span>
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setTimedPhase('setup')}
                className="min-h-[40px] rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white hover:bg-accent-deep"
              >
                آزمون جدید
              </button>
              {lastAttempt.wrongCount + lastAttempt.unansweredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOnlyWrongInResult((v) => !v)}
                  className="min-h-[40px] rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-bold text-ink-2 hover:border-accent"
                >
                  {showOnlyWrongInResult
                    ? 'نمایش همهٔ سؤال‌ها'
                    : 'فقط غلط‌ها و بی‌پاسخ‌ها'}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {timedQuestions
              .filter((q) => {
                if (!showOnlyWrongInResult) return true;
                return timedAnswers[q.id] !== q.correctIndex;
              })
              .map((q, idx) => {
                const choice = timedAnswers[q.id];
                const isCorrect = choice === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 ${
                      isCorrect
                        ? 'border-ok-line bg-ok-soft/40'
                        : 'border-warn-line bg-surface'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                      <span className={isCorrect ? 'text-ok-ink' : 'text-warn-ink'}>
                        سؤال {faNum(idx + 1)} ·{' '}
                        {isCorrect
                          ? 'صحیح'
                          : choice === undefined
                            ? 'بی‌پاسخ'
                            : 'نادرست'}
                      </span>
                      <span className="text-ink-4">{q.moduleNumberLabel}</span>
                    </div>
                    <p className="text-sm font-semibold leading-7 text-ink">
                      <MathText text={q.question} />
                    </p>
                    <p className="mt-2 text-xs text-ok-ink">
                      پاسخ درست:{' '}
                      <MathFormula formula={q.options[q.correctIndex]} block={false} />
                    </p>
                    <p className="mt-1.5 text-xs leading-6 text-ink-2">
                      <MathText text={q.explanation} />
                    </p>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ─────────────── TAB 3: REVIEW MISTAKES ─────────────── */}
      {activeTab === 'mistakes' && (
        <div>
          {wrongQuestions.length === 0 ? (
            <div className="rounded-xl border border-ok-line bg-ok-soft p-8 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-ok" />
              <p className="mt-3 text-sm font-bold text-ok-ink">
                هیچ پاسخ اشتباهی در این بخش ثبت نشده است!
              </p>
              <p className="mt-1 text-xs text-ok-ink/80">
                برای تمرین بیشتر می‌توانی به «تمرین جامع» یا «آزمون زمان‌دار» بروی.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-ink-3">
                {faNum(wrongQuestions.length)} سؤال که آخرین بار اشتباه جواب داده‌ای؛ با «تلاش دوباره» همان سؤال را بدون پاک کردن کل فصل دوباره حل کن.
              </p>
              {wrongQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-warn-line bg-surface p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-warn-ink">
                      اشتباه {faNum(idx + 1)} · {q.moduleNumberLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onClearQuizAnswer(q.id)}
                        className="flex min-h-[32px] items-center gap-1 rounded-md border border-accent-line bg-accent-soft px-2.5 py-1 font-bold text-accent-deep hover:bg-accent-tint dark:text-accent"
                      >
                        <RotateCcw className="h-3 w-3" />
                        تلاش دوباره
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          router.push(`/module/${q.moduleId}/quiz`);
                          onClose();
                        }}
                        className="flex items-center gap-1 font-semibold text-ink-3 hover:text-accent"
                      >
                        صفحهٔ آزمون فصل
                        <ArrowUpLeft className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-semibold leading-8 text-ink">
                    <MathText text={q.question} />
                  </p>
                  {q.formula && (
                    <div className="mt-2">
                      <MathFormula formula={q.formula} block />
                    </div>
                  )}
                  <div className="mt-3 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                    <div className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-danger-ink">
                      پاسخ قبلی تو:{' '}
                      <MathFormula
                        formula={q.options[progressState.quizAnswers[q.id]] ?? ''}
                        block={false}
                      />
                    </div>
                    <div className="rounded-lg border border-ok-line bg-ok-soft px-3 py-2 text-ok-ink">
                      پاسخ درست:{' '}
                      <MathFormula
                        formula={q.options[q.correctIndex]}
                        block={false}
                      />
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs leading-6 text-ink-2">
                    <MathText text={q.explanation} />
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
