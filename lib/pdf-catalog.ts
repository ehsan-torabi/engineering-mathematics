import { EXAM_PAPERS } from './exams/index.ts';

export interface PdfCatalogDocument {
  id: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  path: string;
  kind: 'course' | 'exam';
}

export const COURSE_PDF_ID = 'course-main';

export const COURSE_PDF_DOC: PdfCatalogDocument = {
  id: COURSE_PDF_ID,
  label: 'جزوه اصلی: نکات و مثال‌ها در ریاضیات مهندسی',
  shortLabel: 'جزوه اصلی درس',
  subtitle: 'دکتر طائری / احمدی دارانی / رئیسی',
  path: '/assets/aistudio/Math_Eng1404_92b5e87e.pdf',
  kind: 'course',
};

export function getPdfCatalog(): PdfCatalogDocument[] {
  const examDocs: PdfCatalogDocument[] = EXAM_PAPERS.map((paper) => ({
    id: `exam:${paper.id}`,
    label: `${paper.title} · ${paper.university} (${paper.semester})`,
    shortLabel: `${paper.title} ${paper.semester}`,
    subtitle: `${paper.university}${paper.hasOfficialSolution ? ' · همراه با پاسخنامه' : ''}`,
    path: paper.file,
    kind: 'exam',
  }));
  return [COURSE_PDF_DOC, ...examDocs];
}

/**
 * Convert Persian/Arabic-Indic digits inside a string to ASCII digits.
 */
function toAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/**
 * Extract the first positive page number from a label such as
 * "صفحات ۱۲ تا ۲۰", "ص 7–14", or "p. 35".
 */
export function parseFirstPageNumber(pageRangeLabel?: string): number | null {
  if (!pageRangeLabel) return null;
  const ascii = toAsciiDigits(pageRangeLabel);
  const match = ascii.match(/\d+/);
  if (!match) return null;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 9999 ? parsed : null;
}

/**
 * Build a safely encoded URL with optional `#page=N` fragment for browser PDF viewers.
 */
export function buildPdfHref(path: string, page?: number | null): string {
  const encoded = encodeURI(path);
  if (page && Number.isInteger(page) && page > 0) {
    return `${encoded}#page=${page}`;
  }
  return encoded;
}
