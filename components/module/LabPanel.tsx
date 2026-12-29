'use client';

import React, { useEffect, useState } from 'react';
import {
  FlaskConical,
  Sparkles,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
} from 'lucide-react';
import { CurriculumModule } from '@/lib/curriculum-data';
import {
  LAB_CHALLENGES_BY_SIMULATOR,
  LAB_CHALLENGES_STORAGE_KEY,
} from '@/lib/lab-challenges';
import { useAssistant } from '@/components/shell/AppChrome';
import { faNum } from '@/lib/persian-digits';
import FourierInteractiveStage from '@/components/FourierInteractiveStage';
import FourierIntegralStage from '@/components/FourierIntegralStage';
import FourierTransformStage from '@/components/FourierTransformStage';
import SturmLiouvilleStage from '@/components/SturmLiouvilleStage';
import HeatEquationStage from '@/components/HeatEquationStage';
import WaveEquationStage from '@/components/WaveEquationStage';
import LaplaceStage from '@/components/LaplaceStage';
import ComplexStage from '@/components/ComplexStage';
import PrerequisiteStage from '@/components/PrerequisiteStage';

interface LabPanelProps {
  module: CurriculumModule;
}

const LAB_HINTS: Record<string, string> = {
  prerequisites_foundation:
    'ابزارهای پایه را دستی ورودی بده و نتیجه را ببین؛ پیش از ورود به فوریه.',
  symmetry_orthogonality:
    'توابع را ترکیب کن تا تقارن و تعامد را به‌جای حفظ کردن، ببینی.',
  fourier_series:
    'هارمونیک‌ها را اضافه یا کم کن تا همگرایی سری فوریه را حس کنی.',
  fourier_integral:
    'پریود را به بی‌نهایت برسان تا گذار سری به انتگرال فوریه را ببینی.',
  fourier_transform:
    'پالس‌ها را جابه‌جا کن و جفت زمان-فرکانس را به‌صورت زنده تحلیل کن.',
  sturm_liouville:
    'پارامترهای مسئله مقدار مرزی را تغییر بده تا مقادیر ویژه تغییر کنند.',
  heat_pde:
    'شرایط اولیه و مرزی میله را تنظیم کن و پخش گرما را در زمان ببین.',
  wave_pde:
    'تار را زخش بزن یا ضربه بده؛ انتشار موج، بازتاب از سرها و مدهای ایستاده را ببین.',
  laplace_pde:
    'داده لبه را عوض کن و عمق را ورق بزن؛ میرایی نمایی و فراموشی جزئیات مرز را ببین.',
  complex_analysis:
    'توابع مختلط را دامنه‌رنگی کن و مسیر انتگرال را جابه‌جا ببر؛ قضیه مانده‌ها را زنده بسنج.',
};

/**
 * The interactive simulator zone, now enhanced with guided mini-challenges
 * (persisted locally) and a one-click AI plot/concept explanation helper.
 */
export default function LabPanel({ module }: LabPanelProps) {
  const { openAssistant } = useAssistant();
  const hint = LAB_HINTS[module.simulatorType];
  const challenges =
    LAB_CHALLENGES_BY_SIMULATOR[module.simulatorType] ?? [];

  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [isChallengesOpen, setIsChallengesOpen] = useState(true);
  const [openHintId, setOpenHintId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(LAB_CHALLENGES_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setDoneIds(parsed.filter((x): x is string => typeof x === 'string'));
        }
      } catch {
        // Ignore read error
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleChallenge = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(
          LAB_CHALLENGES_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore write error
      }
      return next;
    });
  };

  const completedCount = challenges.filter((c) => doneIds.includes(c.id)).length;

  const handleExplainLabWithAI = () => {
    openAssistant(
      `در آزمایشگاه تعاملی فصل «${module.title}» هستم (${hint ?? ''}). لطفاً بگو روی کدام پارامترهای این نمودار بیشتر تمرکز کنم، شهود فیزیکی تغییرات آن چیست و در امتحان معمولاً چه نکته‌ای از این بخش سؤال می‌آید؟`
    );
  };

  return (
    <div className="space-y-4">
      {/* Header strip + AI helper CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-ink-3">
          <FlaskConical className="h-4 w-4 shrink-0 text-accent" />
          <span className="leading-5">
            {hint ?? 'آزمایشگاه تعاملی مفاهیم این فصل.'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleExplainLabWithAI}
          className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-accent-line bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent-deep transition-colors hover:bg-accent-tint dark:text-accent"
        >
          <Sparkles className="h-3.5 w-3.5" />
          توضیح نمودار با AI
        </button>
      </div>

      {/* Guided experiment challenges */}
      {challenges.length > 0 && (
        <section
          aria-label="چالش‌های آزمایشگاهی"
          className="overflow-hidden rounded-xl border border-line bg-surface"
        >
          <button
            type="button"
            onClick={() => setIsChallengesOpen((o) => !o)}
            aria-expanded={isChallengesOpen}
            className="flex min-h-[46px] w-full items-center justify-between gap-2 bg-panel px-4 py-2.5 text-start transition-colors hover:bg-muted/70"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-xs font-bold text-ink">
                چالش‌های هدایت‌شدهٔ آزمایشگاه
              </span>
              <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-accent-deep dark:text-accent">
                {faNum(completedCount)}/{faNum(challenges.length)}
              </span>
            </div>
            {isChallengesOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-ink-4" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-ink-4" />
            )}
          </button>

          {isChallengesOpen && (
            <ul className="divide-y divide-line">
              {challenges.map((ch) => {
                const isDone = doneIds.includes(ch.id);
                const hintOpen = openHintId === ch.id;
                return (
                  <li key={ch.id} className="p-3.5">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleChallenge(ch.id)}
                        aria-label={isDone ? 'لغو تکمیل چالش' : 'علامت‌زدن به‌عنوان انجام‌شده'}
                        className="mt-0.5 shrink-0 text-ink-4 transition-colors hover:text-ok"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-ok" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-xs font-bold ${
                            isDone ? 'text-ink-3 line-through' : 'text-ink'
                          }`}
                        >
                          {ch.title}
                        </div>
                        <p className="mt-1 text-xs leading-6 text-ink-3">
                          {ch.goal}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenHintId((prev) =>
                                prev === ch.id ? null : ch.id
                              )
                            }
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink-3 hover:border-warn-line hover:text-warn-ink"
                          >
                            <Lightbulb className="h-3 w-3 text-warn" />
                            {hintOpen ? 'بستن راهنما' : 'راهنما'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssistant(ch.aiPrompt)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-deep hover:bg-accent-tint dark:text-accent"
                          >
                            <Sparkles className="h-3 w-3" />
                            تحلیل با AI
                          </button>
                        </div>

                        {hintOpen && (
                          <p className="mt-2 rounded-lg border border-warn-line bg-warn-soft p-2.5 text-[11px] leading-5 text-warn-ink">
                            {ch.hint}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Domain simulator stage */}
      <div>
        {module.simulatorType === 'prerequisites_foundation' && <PrerequisiteStage />}
        {(module.simulatorType === 'symmetry_orthogonality' ||
          module.simulatorType === 'fourier_series') && (
          <FourierInteractiveStage mode={module.simulatorType} />
        )}
        {module.simulatorType === 'fourier_integral' && <FourierIntegralStage />}
        {module.simulatorType === 'fourier_transform' && <FourierTransformStage />}
        {module.simulatorType === 'sturm_liouville' && <SturmLiouvilleStage />}
        {module.simulatorType === 'heat_pde' && <HeatEquationStage />}
        {module.simulatorType === 'wave_pde' && <WaveEquationStage />}
        {module.simulatorType === 'laplace_pde' && <LaplaceStage />}
        {module.simulatorType === 'complex_analysis' && <ComplexStage />}
      </div>
    </div>
  );
}
