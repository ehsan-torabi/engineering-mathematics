'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  FileText,
  ExternalLink,
  Download,
  ChevronLeft,
  Smartphone,
  Eye,
} from 'lucide-react';
import {
  buildPdfHref,
  COURSE_PDF_ID,
  getPdfCatalog,
  parseFirstPageNumber,
} from '@/lib/pdf-catalog';
import { faNum } from '@/lib/persian-digits';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pageRangeLabel?: string;
  initialDocId?: string;
}

export default function PdfViewerModal({
  isOpen,
  onClose,
  pageRangeLabel,
  initialDocId,
}: PdfViewerModalProps) {
  const catalog = useMemo(() => getPdfCatalog(), []);
  const suggestedPage = useMemo(
    () => parseFirstPageNumber(pageRangeLabel),
    [pageRangeLabel]
  );

  const [selectedDocId, setSelectedDocId] = useState<string>(
    initialDocId || COURSE_PDF_ID
  );
  const [pageInput, setPageInput] = useState<string>(
    suggestedPage ? String(suggestedPage) : ''
  );
  const [appliedPage, setAppliedPage] = useState<number | null>(suggestedPage);
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(false);
  const [forceInlineMobile, setForceInlineMobile] = useState<boolean>(false);

  // Sync suggested document / page whenever the modal opens
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      const mobile =
        window.innerWidth < 768 ||
        /android|iphone|ipad|ipod/i.test(navigator.userAgent);
      setIsMobileDevice(mobile);
      setForceInlineMobile(false);
      setSelectedDocId(initialDocId || COURSE_PDF_ID);
      const nextPage =
        !initialDocId || initialDocId === COURSE_PDF_ID ? suggestedPage : null;
      setAppliedPage(nextPage);
      setPageInput(nextPage ? String(nextPage) : '');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialDocId, suggestedPage]);

  // Escape close + body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeDoc =
    catalog.find((d) => d.id === selectedDocId) ?? catalog[0];
  const activeHref = buildPdfHref(activeDoc.path, appliedPage);
  const downloadHref = buildPdfHref(activeDoc.path, null);
  const fileName = activeDoc.path.split('/').pop() || 'document.pdf';

  const handleSelectDoc = (docId: string) => {
    setSelectedDocId(docId);
    if (docId === COURSE_PDF_ID && suggestedPage) {
      setAppliedPage(suggestedPage);
      setPageInput(String(suggestedPage));
    } else {
      setAppliedPage(null);
      setPageInput('');
    }
  };

  const handleApplyPage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pageInput
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();
    const num = Number.parseInt(cleaned, 10);
    if (Number.isFinite(num) && num > 0 && num <= 9999) {
      setAppliedPage(num);
      setPageInput(String(num));
    } else {
      setAppliedPage(null);
      setPageInput('');
    }
  };

  const showMobileFallback = isMobileDevice && !forceInlineMobile;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مشاهده جزوه و فایل‌های PDF"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="بستن پنجره جزوه"
        onClick={onClose}
        tabIndex={-1}
        className="animate-backdrop absolute inset-0 cursor-default bg-ink-solid/60 backdrop-blur-xs"
      />

      {/* Modal panel — bottom sheet on mobile, full modal on desktop */}
      <div className="animate-overlay relative flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border border-b-0 border-line-strong bg-surface shadow-2xl sm:h-[88vh] sm:rounded-2xl sm:border-b">
        {/* Grab handle on mobile */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line-strong sm:hidden"
        />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-ink">
                {activeDoc.label}
              </h3>
              <p className="truncate text-[11px] text-ink-3 sm:text-xs">
                {activeDoc.kind === 'course' && pageRangeLabel
                  ? `بخش مرتبط با فصل فعلی: ${pageRangeLabel}`
                  : activeDoc.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={activeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-muted sm:px-3"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">باز کردن</span>
            </a>
            <a
              href={downloadHref}
              download={fileName}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-accent-line bg-accent-soft px-2.5 py-1.5 text-xs font-bold text-accent-deep hover:bg-accent-tint dark:text-accent sm:px-3"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">دانلود</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-3 hover:bg-muted hover:text-ink"
              aria-label="بستن پنجره جزوه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Document Switcher & Page Jump bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-2.5 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label
              htmlFor="pdf-doc-select"
              className="shrink-0 text-[11px] font-bold text-ink-3"
            >
              فایل:
            </label>
            <select
              id="pdf-doc-select"
              value={activeDoc.id}
              onChange={(e) => handleSelectDoc(e.target.value)}
              className="min-h-[38px] w-full min-w-0 rounded-lg border border-line-strong bg-panel px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-accent"
            >
              <optgroup label="جزوه اصلی درس">
                <option value={catalog[0].id}>{catalog[0].label}</option>
              </optgroup>
              <optgroup label="سؤالات امتحانی دوره‌های قبل">
                {catalog
                  .filter((d) => d.kind === 'exam')
                  .map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.label}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <form
            onSubmit={handleApplyPage}
            className="flex shrink-0 items-center gap-1.5"
          >
            <label
              htmlFor="pdf-page-input"
              className="text-[11px] font-bold text-ink-3"
            >
              صفحه:
            </label>
            <input
              id="pdf-page-input"
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              placeholder={suggestedPage ? faNum(suggestedPage) : '۱'}
              className="min-h-[38px] w-16 rounded-lg border border-line-strong bg-panel px-2 py-1 text-center font-mono text-xs text-ink outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="flex min-h-[38px] items-center gap-1 rounded-lg bg-accent-solid px-2.5 py-1 text-xs font-bold text-white hover:bg-accent-deep"
            >
              برو
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Viewer body */}
        <div className="relative flex-1 overflow-y-auto bg-muted pb-[env(safe-area-inset-bottom)]">
          {showMobileFallback ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Smartphone className="h-7 w-7" />
              </div>
              <h4 className="text-sm font-bold text-ink">
                نمایش بهینه فایل PDF در موبایل
              </h4>
              <p className="mt-2 max-w-sm text-xs leading-6 text-ink-3">
                بسیاری از مرورگرهای اندروید و آیفون فایل PDF را داخل کادر نشان نمی‌دهند. برای خواندن روان، زوم راحت و مطالعهٔ آفلاین، فایل را مستقیم باز یا دانلود کن.
              </p>

              <div className="mt-5 flex w-full max-w-xs flex-col gap-2.5">
                <a
                  href={activeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-accent-deep"
                >
                  <ExternalLink className="h-4 w-4" />
                  باز کردن در نمایشگر PDF
                  {appliedPage ? ` (ص ${faNum(appliedPage)})` : ''}
                </a>
                <a
                  href={downloadHref}
                  download={fileName}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-xs font-bold text-ink hover:bg-panel"
                >
                  <Download className="h-4 w-4 text-accent" />
                  دانلود فایل روی دستگاه
                </a>
                <button
                  type="button"
                  onClick={() => setForceInlineMobile(true)}
                  className="mt-1 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-ink-3 hover:text-ink"
                >
                  <Eye className="h-3.5 w-3.5" />
                  تلاش برای پیش‌نمایش درون صفحه
                </button>
              </div>
            </div>
          ) : (
            <iframe
              key={activeHref}
              src={activeHref}
              title={activeDoc.label}
              className="h-full w-full border-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
