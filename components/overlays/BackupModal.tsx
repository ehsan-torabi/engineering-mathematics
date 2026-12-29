'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  HardDrive,
  Upload,
} from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useStudyProgress } from '@/lib/study-progress-context';
import {
  parseStudyBackup,
  type StudyBackupPayload,
} from '@/lib/study-engine';
import { faNum } from '@/lib/persian-digits';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Local JSON export/import dialog so learners can back up or transfer all
 * study progress, notes, bookmarks, exam self-ratings, and mock exam history
 * without creating an account.
 */
export default function BackupModal({ isOpen, onClose }: BackupModalProps) {
  const {
    progressState,
    bookmarks,
    examRatings,
    examHistory,
    examSeenIds,
    getBackupJson,
    importBackupPayload,
  } = useStudyProgress();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [pendingPayload, setPendingPayload] =
    useState<StudyBackupPayload | null>(null);

  const handleDownload = () => {
    try {
      const json = getBackupJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `engineering-math-backup-${dateStamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage({
        kind: 'ok',
        text: 'فایل پشتیبان با موفقیت دانلود شد.',
      });
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'ساخت فایل پشتیبان ناموفق بود. دوباره تلاش کنید.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusMessage(null);
    setPendingPayload(null);

    try {
      const text = await file.text();
      const result = parseStudyBackup(text);
      if (!result.ok) {
        setStatusMessage({ kind: 'error', text: result.error });
        return;
      }
      setPendingPayload(result.payload);
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'خواندن فایل انتخاب‌شده ناموفق بود.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingPayload) return;
    importBackupPayload(pendingPayload);
    setPendingPayload(null);
    setStatusMessage({
      kind: 'ok',
      text: 'پشتیبان با موفقیت بازیابی و روی مرورگر ذخیره شد.',
    });
  };

  const notesCount = Object.values(progressState.moduleNotes).filter(
    (n) => n && n.trim().length > 0
  ).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setPendingPayload(null);
        setStatusMessage(null);
        onClose();
      }}
      ariaLabel="پشتیبان‌گیری و بازیابی داده‌ها"
      title="پشتیبان‌گیری محلی (JSON)"
      description="تمام پیشرفت مطالعه، یادداشت‌ها، دست‌خط‌های تخته، نشان‌شده‌ها، فلش‌کارت‌ها، امتیازدهی امتحانات و تاریخچهٔ آزمون‌ها فقط در مرورگر خودت ذخیره می‌شود."
      icon={<HardDrive className="h-5 w-5" />}
      widthClass="max-w-lg"
    >
      {/* Current summary */}
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="mb-2.5 text-xs font-bold text-ink-3">
          خلاصهٔ داده‌های فعلی این مرورگر
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">درس‌نامه‌ها</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(progressState.completedSubtopics.length)}
            </div>
          </div>
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">مسائل حل‌شده</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(progressState.completedExamples.length)}
            </div>
          </div>
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">پاسخ‌های خودآزمایی</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(Object.keys(progressState.quizAnswers).length)}
            </div>
          </div>
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">نشان‌شده‌ها</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(bookmarks.length)}
            </div>
          </div>
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">ارزیابی امتحانات</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(Object.keys(examRatings).length)}
            </div>
          </div>
          <div className="rounded-lg bg-panel p-2.5">
            <div className="text-[11px] text-ink-4">تاریخچهٔ آزمون / یادداشت</div>
            <div className="mt-0.5 font-bold tabular-nums text-ink">
              {faNum(examHistory.length)} / {faNum(notesCount)}
            </div>
          </div>
        </div>
        {examSeenIds.length > 0 && (
          <p className="mt-2.5 text-[11px] text-ink-4">
            همراه با {faNum(examSeenIds.length)} سؤال دیده‌شده در بانک امتحانات
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleDownload}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
        >
          <Download className="h-4 w-4" />
          دانلود پشتیبان (JSON)
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-3 text-xs font-bold text-ink transition-colors hover:border-accent hover:text-accent-deep dark:hover:text-accent"
        >
          <Upload className="h-4 w-4" />
          انتخاب فایل برای بازیابی
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="فایل پشتیبان JSON"
        />
      </div>

      {/* Import preview & confirmation */}
      {pendingPayload && (
        <div className="animate-rise mt-4 rounded-xl border border-warn-line bg-warn-soft p-4">
          <div className="text-xs font-bold text-warn-ink">
            تأیید بازیابی فایل پشتیبان
          </div>
          <p className="mt-1.5 text-xs leading-6 text-warn-ink/90">
            این فایل شامل{' '}
            <strong className="tabular-nums">
              {faNum(pendingPayload.progress.completedSubtopics.length)}
            </strong>{' '}
            درس‌نامه،{' '}
            <strong className="tabular-nums">
              {faNum(pendingPayload.progress.completedExamples.length)}
            </strong>{' '}
            مثال،{' '}
            <strong className="tabular-nums">
              {faNum(Object.keys(pendingPayload.progress.quizAnswers).length)}
            </strong>{' '}
            پاسخ خودآزمایی،{' '}
            <strong className="tabular-nums">
              {faNum(pendingPayload.progress.bookmarks.length)}
            </strong>{' '}
            نشان‌شده و{' '}
            <strong className="tabular-nums">
              {faNum(pendingPayload.progress.examHistory.length)}
            </strong>{' '}
            آزمون زمان‌دار است. بازیابی، داده‌های فعلی این مرورگر را جایگزین می‌کند.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmImport}
              className="min-h-[40px] rounded-lg bg-accent-solid px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-deep"
            >
              تأیید و جایگزینی
            </button>
            <button
              type="button"
              onClick={() => setPendingPayload(null)}
              className="min-h-[40px] rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-bold text-ink-2 transition-colors hover:text-ink"
            >
              انصراف
            </button>
          </div>
        </div>
      )}

      {/* Status feedback */}
      {statusMessage && (
        <div
          role={statusMessage.kind === 'error' ? 'alert' : 'status'}
          className={`animate-rise mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
            statusMessage.kind === 'ok'
              ? 'border-ok-line bg-ok-soft text-ok-ink'
              : 'border-danger-line bg-danger-soft text-danger-ink'
          }`}
        >
          {statusMessage.kind === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}
    </Modal>
  );
}
