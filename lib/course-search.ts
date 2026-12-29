import { CURRICULUM_MODULES } from './curriculum-data.ts';
import type { CurriculumModule } from './curriculum-data.ts';
import { EXAM_PAPERS } from './exams/index.ts';
import type { ExamPaper } from './exams/types.ts';
import { extractAllFormulas } from './study-engine.ts';

export type SearchResultKind = 'lesson' | 'formula' | 'example' | 'exam';

export interface CourseSearchResult {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  snippet?: string;
  formula?: string;
  href: string;
}

export interface BookmarkResolvedItem {
  key: string;
  kind: 'lesson' | 'example' | 'exam';
  title: string;
  subtitle: string;
  href: string;
}

/**
 * Normalize Persian/Arabic characters and whitespace for forgiving search.
 */
export function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  const norm = normalizeSearchText(haystack);
  return tokens.every((tok) => norm.includes(tok));
}

export function getLessonHref(moduleId: string, subtopicIndex: number): string {
  return subtopicIndex > 0
    ? `/module/${moduleId}/lesson/${subtopicIndex + 1}`
    : `/module/${moduleId}`;
}

export function getExampleHref(moduleId: string, exampleIndex: number): string {
  return exampleIndex > 0
    ? `/module/${moduleId}/examples/${exampleIndex + 1}`
    : `/module/${moduleId}/examples`;
}

export function getExamQuestionHref(paperId: string, questionId: string): string {
  return `/exams?paper=${encodeURIComponent(paperId)}&q=${encodeURIComponent(questionId)}`;
}

/**
 * Course-wide search across lessons, formulas, worked examples, and past exam
 * questions. Uses forgiving Persian/Arabic normalization and AND-matching across
 * space-separated tokens.
 */
export function searchCourseCatalog(
  rawQuery: string,
  options?: {
    kind?: SearchResultKind | 'all';
    limit?: number;
    modules?: CurriculumModule[];
    examPapers?: ExamPaper[];
  }
): CourseSearchResult[] {
  const query = normalizeSearchText(rawQuery);
  if (!query) return [];

  const tokens = query.split(' ').filter(Boolean);
  const kindFilter = options?.kind ?? 'all';
  const limit = options?.limit ?? 24;
  const modules = options?.modules ?? CURRICULUM_MODULES;
  const examPapers = options?.examPapers ?? EXAM_PAPERS;

  const results: CourseSearchResult[] = [];

  if (kindFilter === 'all' || kindFilter === 'lesson') {
    for (const mod of modules) {
      mod.subtopics.forEach((sub, idx) => {
        const hay = [
          sub.title,
          sub.summary,
          mod.title,
          mod.shortTitle,
          mod.numberLabel,
          ...(sub.conceptualPoints ?? []),
        ].join(' ');
        if (matchesAllTokens(hay, tokens)) {
          results.push({
            id: `lesson:${sub.id}`,
            kind: 'lesson',
            title: sub.title,
            subtitle: `${mod.numberLabel} · درس‌نامه`,
            snippet: sub.summary,
            href: getLessonHref(mod.id, idx),
          });
        }
      });
    }
  }

  if (kindFilter === 'all' || kindFilter === 'formula') {
    const formulas = extractAllFormulas(modules);
    for (const f of formulas) {
      const hay = [
        f.label,
        f.formula,
        f.note ?? '',
        f.subtopicTitle,
        f.moduleTitle,
        f.moduleNumberLabel,
      ].join(' ');
      if (matchesAllTokens(hay, tokens)) {
        results.push({
          id: `formula:${f.id}`,
          kind: 'formula',
          title: f.label,
          subtitle: `${f.moduleNumberLabel} · ${f.subtopicTitle}`,
          formula: f.formula,
          snippet: f.note,
          href: getLessonHref(f.moduleId, f.subtopicIndex),
        });
      }
    }
  }

  if (kindFilter === 'all' || kindFilter === 'example') {
    for (const mod of modules) {
      mod.workedExamples.forEach((ex, idx) => {
        const hay = [
          ex.title,
          ex.problemStatement,
          ex.problemFormula,
          mod.title,
          mod.numberLabel,
          ex.difficulty,
        ].join(' ');
        if (matchesAllTokens(hay, tokens)) {
          results.push({
            id: `example:${ex.id}`,
            kind: 'example',
            title: ex.title,
            subtitle: `${mod.numberLabel} · مثال حل‌شده`,
            snippet: ex.problemStatement,
            formula: ex.problemFormula,
            href: getExampleHref(mod.id, idx),
          });
        }
      });
    }
  }

  if (kindFilter === 'all' || kindFilter === 'exam') {
    for (const paper of examPapers) {
      for (const q of paper.questions) {
        const hay = [
          q.statement,
          q.statementFormula ?? '',
          q.topic,
          q.approach,
          paper.title,
          paper.university,
          paper.semester,
        ].join(' ');
        if (matchesAllTokens(hay, tokens)) {
          results.push({
            id: `exam:${q.id}`,
            kind: 'exam',
            title: q.statement,
            subtitle: `${paper.university} · ${paper.title} · سؤال ${q.numberLabel}`,
            formula: q.statementFormula,
            href: getExamQuestionHref(paper.id, q.id),
          });
        }
      }
    }
  }

  return results.slice(0, limit);
}

/**
 * Resolve stored bookmark keys (`lesson:...`, `example:...`, `exam:...`) into
 * navigable display items for the Course Home bookmarks panel.
 */
export function resolveBookmarkItems(
  bookmarkKeys: string[],
  modules: CurriculumModule[] = CURRICULUM_MODULES,
  examPapers: ExamPaper[] = EXAM_PAPERS
): BookmarkResolvedItem[] {
  const out: BookmarkResolvedItem[] = [];

  for (const key of bookmarkKeys) {
    if (key.startsWith('lesson:')) {
      const id = key.slice('lesson:'.length);
      for (const mod of modules) {
        const idx = mod.subtopics.findIndex((s) => s.id === id);
        if (idx !== -1) {
          const sub = mod.subtopics[idx];
          out.push({
            key,
            kind: 'lesson',
            title: sub.title,
            subtitle: `${mod.numberLabel} · درس‌نامه`,
            href: getLessonHref(mod.id, idx),
          });
          break;
        }
      }
    } else if (key.startsWith('example:')) {
      const id = key.slice('example:'.length);
      for (const mod of modules) {
        const idx = mod.workedExamples.findIndex((e) => e.id === id);
        if (idx !== -1) {
          const ex = mod.workedExamples[idx];
          out.push({
            key,
            kind: 'example',
            title: ex.title,
            subtitle: `${mod.numberLabel} · مثال حل‌شده`,
            href: getExampleHref(mod.id, idx),
          });
          break;
        }
      }
    } else if (key.startsWith('exam:')) {
      const id = key.slice('exam:'.length);
      for (const paper of examPapers) {
        const q = paper.questions.find((item) => item.id === id);
        if (q) {
          out.push({
            key,
            kind: 'exam',
            title: q.statement,
            subtitle: `${paper.university} · ${paper.title} · سؤال ${q.numberLabel}`,
            href: getExamQuestionHref(paper.id, q.id),
          });
          break;
        }
      }
    }
  }

  return out;
}
