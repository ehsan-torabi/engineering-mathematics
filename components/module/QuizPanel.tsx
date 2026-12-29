'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Trophy,
  Circle,
} from 'lucide-react';
import { CurriculumModule } from '@/lib/curriculum-data';
import MathFormula, { MathText } from '@/components/MathFormula';
import { faNum } from '@/lib/persian-digits';

interface QuizPanelProps {
  module: CurriculumModule;
  quizAnswers: Record<string, number>;
  onSelectQuizAnswer: (questionId: string, optionIdx: number) => void;
  onClearQuizAnswer?: (questionId: string) => void;
  onResetModuleQuiz: () => void;
}

/**
 * Self-assessment, one question at a time. Answer reveals instant feedback
 * plus the reasoning; a dot rail shows progress and lets the learner jump
 * around or focus strictly on wrong answers. Finishing all questions shows a
 * score card with retry actions.
 */
export default function QuizPanel({
  module,
  quizAnswers,
  onSelectQuizAnswer,
  onClearQuizAnswer,
  onResetModuleQuiz,
}: QuizPanelProps) {
  const questions = module.practiceQuestions;

  const firstUnansweredIdx = useMemo(() => {
    const idx = questions.findIndex((q) => quizAnswers[q.id] === undefined);
    return idx === -1 ? 0 : idx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [module.id]);

  const [currentIdx, setCurrentIdx] = useState(firstUnansweredIdx);
  const [reviewWrongOnly, setReviewWrongOnly] = useState(false);

  if (questions.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-8 text-center text-sm text-ink-3">
        برای این فصل پرسش خودآزمایی ثبت نشده است.
      </p>
    );
  }

  const wrongQuestions = questions.filter((q) => {
    const choice = quizAnswers[q.id];
    return choice !== undefined && choice !== q.correctIndex;
  });

  const visibleQuestions =
    reviewWrongOnly && wrongQuestions.length > 0 ? wrongQuestions : questions;
  const safeIdx = Math.min(currentIdx, Math.max(0, visibleQuestions.length - 1));
  const question = visibleQuestions[safeIdx];
  const userChoice = quizAnswers[question.id];
  const isAnswered = userChoice !== undefined;
  const isCorrect = userChoice === question.correctIndex;

  const correctCount = questions.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;
  const answeredCount = questions.filter(
    (q) => quizAnswers[q.id] !== undefined
  ).length;
  const allAnswered = answeredCount === questions.length;

  const handleReset = () => {
    onResetModuleQuiz();
    setReviewWrongOnly(false);
    setCurrentIdx(0);
  };

  /* ── Score card: every question answered ── */
  if (allAnswered && !reviewWrongOnly) {
    const scorePercent = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="animate-rise mx-auto max-w-xl rounded-xl border border-line bg-surface p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft">
          <Trophy
            className={`h-7 w-7 ${
              scorePercent >= 70 ? 'text-ok' : 'text-accent'
            }`}
          />
        </div>
        <h2 className="mt-4 text-lg font-bold text-ink">
          خودآزمایی این فصل را کامل جواب دادی
        </h2>
        <p className="mt-2 text-sm leading-7 text-ink-3">
          <span className="font-bold tabular-nums text-ink">
            {faNum(correctCount)} از {faNum(questions.length)}
          </span>{' '}
          پاسخ صحیح · نمره{' '}
          <span className="font-bold tabular-nums text-ink">{faNum(scorePercent)}٪</span>
        </p>
        <p className="mt-1 text-xs leading-6 text-ink-3">
          {scorePercent >= 70
            ? 'تسلط خوبی بر این فصل داری؛ سراغ فصل بعد برو.'
            : 'پاسخ‌ها را مرور کن یا درس‌نامه‌های فصل را یک‌بار دیگر بخوان.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setReviewWrongOnly(true);
                setCurrentIdx(0);
              }}
              className="rounded-lg border border-warn-line bg-warn-soft px-4 py-2 text-xs font-bold text-warn-ink transition-colors hover:bg-warn-tint"
            >
              مرور اشتباهات ({faNum(wrongQuestions.length)})
            </button>
          )}
          <button
            type="button"
            onClick={() => setCurrentIdx(0)}
            className="rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-bold text-ink-2 transition-colors hover:border-accent hover:text-accent"
          >
            مرور پاسخ‌ها
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            آزمون مجدد
          </button>
        </div>
      </div>
    );
  }

  /* ── One question at a time ── */
  return (
    <div className="mx-auto max-w-2xl">
      {/* Wrong-answers review toggle */}
      {wrongQuestions.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setReviewWrongOnly((v) => !v);
              setCurrentIdx(0);
            }}
            className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              reviewWrongOnly
                ? 'border-warn-line bg-warn-soft text-warn-ink'
                : 'border-line bg-surface text-ink-2 hover:border-warn hover:text-warn-ink'
            }`}
          >
            {reviewWrongOnly
              ? 'بازگشت به همهٔ سؤال‌ها'
              : `فقط مرور اشتباهات (${faNum(wrongQuestions.length)})`}
          </button>
        </div>
      )}

      {/* Progress dot rail */}
      <div
        className="mb-5 flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="پیشرفت خودآزمایی"
      >
        {visibleQuestions.map((q, idx) => {
          const choice = quizAnswers[q.id];
          const state =
            choice === undefined
              ? 'unanswered'
              : choice === q.correctIndex
                ? 'correct'
                : 'wrong';
          return (
            <button
              key={q.id}
              type="button"
              role="tab"
              aria-selected={idx === safeIdx}
              aria-label={`سوال ${faNum(idx + 1)}`}
              onClick={() => setCurrentIdx(idx)}
              className={`flex h-9 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums transition-colors sm:h-8 sm:w-8 sm:text-[11px] ${
                idx === safeIdx
                  ? 'bg-accent-solid text-white'
                  : state === 'correct'
                    ? 'bg-ok-soft text-ok-ink'
                    : state === 'wrong'
                      ? 'bg-danger-soft text-danger-ink'
                      : 'bg-muted text-ink-4 hover:bg-line'
              }`}
            >
              {faNum(idx + 1)}
            </button>
          );
        })}
        <span className="ms-2 text-[11px] font-semibold tabular-nums text-ink-4">
          {faNum(answeredCount)}/{faNum(questions.length)} پاسخ داده شد
        </span>
      </div>

      {/* Question card */}
      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="text-xs font-bold text-accent-deep dark:text-accent">
          سوال {faNum(safeIdx + 1)} از {faNum(visibleQuestions.length)}
        </div>

        <p className="mt-2.5 text-[15px] font-semibold leading-8 text-ink">
          <MathText text={question.question} />
        </p>

        {question.formula && (
          <div className="mt-3">
            <MathFormula formula={question.formula} block />
          </div>
        )}

        <div className="mt-5 space-y-2" role="radiogroup" aria-label="گزینه‌های پاسخ">
          {question.options.map((opt, optIdx) => {
            const isSelected = userChoice === optIdx;
            const isCorrectOption = optIdx === question.correctIndex;

            let optionClass =
              'border-line-strong bg-surface text-ink hover:border-accent';
            if (isAnswered) {
              if (isCorrectOption) {
                optionClass = 'border-ok bg-ok-soft text-ok-ink font-bold';
              } else if (isSelected) {
                optionClass = 'border-danger bg-danger-soft text-danger-ink';
              } else {
                optionClass = 'border-line bg-panel text-ink-4';
              }
            }

            return (
              <button
                key={optIdx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isAnswered}
                onClick={() => onSelectQuizAnswer(question.id, optIdx)}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 overflow-x-auto rounded-lg border px-4 py-3 text-start text-[13px] transition-colors disabled:cursor-default ${optionClass}`}
              >
                <span className="min-w-0 flex-1 overflow-x-auto">
                  <MathFormula formula={opt} block={false} />
                </span>
                {isAnswered && isCorrectOption && (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-ok" />
                )}
                {isAnswered && isSelected && !isCorrectOption && (
                  <XCircle className="h-4.5 w-4.5 shrink-0 text-danger" />
                )}
                {isAnswered && !isSelected && !isCorrectOption && (
                  <Circle className="h-4 w-4 shrink-0 opacity-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {isAnswered && (
          <div
            className={`animate-rise mt-5 rounded-lg border p-4 text-[13px] leading-7 ${
              isCorrect
                ? 'border-ok-line bg-ok-soft text-ok-ink'
                : 'border-warn-line bg-warn-soft text-warn-ink'
            }`}
          >
            <strong className="font-bold">
              {isCorrect ? 'پاسخ صحیح است. ' : 'پاسخ نادرست است. '}
            </strong>
            <MathText text={question.explanation} />
            {!isCorrect && onClearQuizAnswer && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => onClearQuizAnswer(question.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  تلاش دوباره این سؤال
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Question navigation */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={safeIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-bold text-ink-2 transition-colors hover:border-line-strong disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
          سوال قبلی
        </button>

        {safeIdx < visibleQuestions.length - 1 ? (
          <button
            type="button"
            onClick={() =>
              setCurrentIdx((i) => Math.min(visibleQuestions.length - 1, i + 1))
            }
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
          >
            سوال بعدی
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-end text-xs text-ink-4">
            {reviewWrongOnly
              ? 'پایان مرور اشتباهات'
              : 'آخرین سوال باقی‌مانده را جواب بده'}
          </span>
        )}
      </div>
    </div>
  );
}
