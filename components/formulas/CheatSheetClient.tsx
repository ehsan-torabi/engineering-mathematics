'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Layers,
  Printer,
  Search,
  X,
  Check,
  Copy,
  ArrowLeft,
} from 'lucide-react';
import { CURRICULUM_MODULES, type ModuleId } from '@/lib/curriculum-data';
import { extractAllFormulas, type FormulaCatalogEntry } from '@/lib/study-engine';
import { getLessonHref } from '@/lib/course-search';
import MathFormula, { MathText } from '@/components/MathFormula';
import { faNum } from '@/lib/persian-digits';

export default function CheatSheetClient() {
  const allFormulas = useMemo(() => extractAllFormulas(CURRICULUM_MODULES), []);
  const [selectedModules, setSelectedModules] = useState<ModuleId[]>(() =>
    CURRICULUM_MODULES.map((m) => m.id)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [density, setDensity] = useState<'compact' | 'detailed'>('compact');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleModule = (id: ModuleId) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = selectedModules.length === CURRICULUM_MODULES.length;

  const grouped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const selectedSet = new Set(selectedModules);

    const groups: {
      moduleId: ModuleId;
      numberLabel: string;
      title: string;
      items: FormulaCatalogEntry[];
    }[] = [];

    for (const mod of CURRICULUM_MODULES) {
      if (!selectedSet.has(mod.id)) continue;
      const items = allFormulas.filter((entry) => {
        if (entry.moduleId !== mod.id) return false;
        if (tokens.length === 0) return true;
        const hay = [
          entry.label,
          entry.subtopicTitle,
          entry.formula,
          entry.note || '',
        ]
          .join(' ')
          .toLowerCase();
        return tokens.every((tok) => hay.includes(tok));
      });
      if (items.length > 0) {
        groups.push({
          moduleId: mod.id,
          numberLabel: mod.numberLabel,
          title: mod.shortTitle.replace(/^\d+\.\s*/, ''),
          items,
        });
      }
    }
    return groups;
  }, [allFormulas, selectedModules, searchQuery]);

  const totalVisible = useMemo(
    () => grouped.reduce((sum, g) => sum + g.items.length, 0),
    [grouped]
  );

  const handleCopyLatex = (id: string, formula: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(formula).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
      {/* Screen header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-accent">
            <FileSpreadsheet className="h-4 w-4" />
            مرجع سریع شب امتحان
          </div>
          <h1 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
            برگه فرمول قابل چاپ (Cheat Sheet)
          </h1>
          <p className="mt-1 text-xs leading-6 text-ink-3 sm:text-sm">
            فصل‌های مورد نظرت را انتخاب کن و یک برگه خلاصه A4 تمیز چاپ کن یا به PDF تبدیل کن.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/flashcards"
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-accent hover:text-accent"
          >
            <Layers className="h-4 w-4 text-accent" />
            تمرین با فلش‌کارت
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white hover:bg-accent-deep"
          >
            <Printer className="h-4 w-4" />
            چاپ / ذخیره PDF
          </button>
        </div>
      </div>

      {/* Print-only title */}
      <div className="hidden border-b border-slate-300 pb-2 text-center print:mb-4 print:block">
        <h1 className="text-lg font-bold text-black">
          خلاصه فرمول‌ها و قضایای ریاضیات مهندسی
        </h1>
        <p className="mt-0.5 text-[10px] text-slate-600">
          تعداد فرمول‌ها: {faNum(totalVisible)} · نسخه چاپی شب امتحان
        </p>
      </div>

      {/* Controls — hidden when printing */}
      <div className="mb-5 space-y-3 rounded-xl border border-line bg-surface p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="فیلتر فرمول‌ها: فوریه، گرما، پارسوال…"
              className="min-h-[40px] w-full rounded-lg border border-line-strong bg-panel py-2 pe-9 ps-9 text-xs text-ink outline-none focus:border-accent sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="پاک کردن جستجو"
                className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-4 hover:bg-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-line bg-panel p-1">
            <button
              type="button"
              onClick={() => setDensity('compact')}
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold ${
                density === 'compact'
                  ? 'bg-accent-solid text-white'
                  : 'text-ink-3 hover:text-ink'
              }`}
            >
              فشرده (۲ ستونه)
            </button>
            <button
              type="button"
              onClick={() => setDensity('detailed')}
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold ${
                density === 'detailed'
                  ? 'bg-accent-solid text-white'
                  : 'text-ink-3 hover:text-ink'
              }`}
            >
              کامل با توضیح
            </button>
          </div>
        </div>

        {/* Chapter checkboxes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setSelectedModules(
                allSelected ? [] : CURRICULUM_MODULES.map((m) => m.id)
              )
            }
            className="rounded-md border border-line-strong bg-panel px-2.5 py-1 text-[11px] font-bold text-ink hover:border-accent"
          >
            {allSelected ? 'حذف همه' : 'انتخاب همه'}
          </button>
          {CURRICULUM_MODULES.map((mod) => {
            const checked = selectedModules.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => toggleModule(mod.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  checked
                    ? 'border-accent bg-accent-soft text-accent-deep dark:text-accent'
                    : 'border-line bg-surface text-ink-4 hover:text-ink-2'
                }`}
              >
                {mod.shortTitle}
              </button>
            );
          })}
          <span className="ms-auto text-[11px] tabular-nums text-ink-4">
            {faNum(totalVisible)} فرمول
          </span>
        </div>
      </div>

      {/* Cheat sheet body */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-10 text-center print:hidden">
          <p className="text-sm font-bold text-ink">
            فرمولی برای نمایش انتخاب نشده است.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedModules(CURRICULUM_MODULES.map((m) => m.id));
              setSearchQuery('');
            }}
            className="mt-4 min-h-[40px] rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white hover:bg-accent-deep"
          >
            نمایش همه فصل‌ها
          </button>
        </div>
      ) : (
        <div className="space-y-6 print:space-y-4">
          {grouped.map((group) => (
            <section
              key={group.moduleId}
              className="break-inside-avoid-page print:break-inside-auto"
            >
              <h2 className="mb-2.5 flex items-center gap-2 border-b border-line pb-1.5 text-sm font-bold text-ink print:mb-1.5 print:border-slate-400 print:pb-1 print:text-xs print:text-black">
                <span className="rounded bg-accent-soft px-2 py-0.5 text-[11px] text-accent-deep dark:text-accent print:bg-slate-200 print:text-black">
                  {group.numberLabel}
                </span>
                <span>{group.title}</span>
              </h2>

              <div
                className={
                  density === 'compact'
                    ? 'grid grid-cols-1 gap-2 sm:grid-cols-2 print:grid-cols-2 print:gap-1.5'
                    : 'grid grid-cols-1 gap-2.5 print:gap-2'
                }
              >
                {group.items.map((item) => (
                  <article
                    key={item.id}
                    className="break-inside-avoid rounded-xl border border-line bg-surface p-3 print:rounded-md print:border-slate-300 print:bg-white print:p-2"
                  >
                    <div className="mb-1.5 flex items-start justify-between gap-2 print:mb-1">
                      <h3 className="text-xs font-bold leading-5 text-ink print:text-[10.5px] print:leading-4 print:text-black">
                        <MathText text={item.label} />
                      </h3>
                      <div className="flex shrink-0 items-center gap-1 print:hidden">
                        <button
                          type="button"
                          onClick={() => handleCopyLatex(item.id, item.formula)}
                          aria-label="کپی LaTeX"
                          className="rounded border border-line bg-panel p-1 text-ink-4 hover:border-accent hover:text-accent"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3 w-3 text-ok" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                        <Link
                          href={getLessonHref(item.moduleId, item.subtopicIndex)}
                          aria-label="رفتن به درس‌نامه"
                          className="rounded border border-line bg-panel p-1 text-ink-4 hover:border-accent hover:text-accent"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg bg-paper px-2.5 py-1.5 print:overflow-visible print:bg-transparent print:px-0 print:py-0.5 print:text-[10px] print:text-black">
                      <MathFormula formula={item.formula} block />
                    </div>

                    {density === 'detailed' && item.note && (
                      <p className="mt-1.5 text-[11px] leading-5 text-ink-3 print:mt-1 print:text-[9.5px] print:leading-3.5 print:text-slate-700">
                        <MathText text={item.note} />
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
