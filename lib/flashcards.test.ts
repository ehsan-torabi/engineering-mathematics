import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterFlashcards,
  normalizeFlashcardRatings,
  shuffleFlashcards,
  summarizeFlashcardRatings,
} from './flashcards.ts';
import type { FormulaCatalogEntry } from './study-engine.ts';

const MOCK_CARDS: FormulaCatalogEntry[] = [
  {
    id: 'c1',
    moduleId: 'module_1_definitions',
    moduleNumberLabel: 'بخش ۱',
    moduleTitle: 'تقارن',
    subtopicId: 's1',
    subtopicIndex: 0,
    subtopicTitle: 'زوج و فرد',
    pdfPages: '۱',
    label: 'تابع زوج',
    formula: 'f(-x)=f(x)',
  },
  {
    id: 'c2',
    moduleId: 'module_2_fourier_series',
    moduleNumberLabel: 'بخش ۲',
    moduleTitle: 'سری فوریه',
    subtopicId: 's2',
    subtopicIndex: 0,
    subtopicTitle: 'ضرایب',
    pdfPages: '۵',
    label: 'پارسوال',
    formula: '\\frac{1}{L}\\int f^2',
  },
  {
    id: 'c3',
    moduleId: 'module_2_fourier_series',
    moduleNumberLabel: 'بخش ۲',
    moduleTitle: 'سری فوریه',
    subtopicId: 's3',
    subtopicIndex: 1,
    subtopicTitle: 'همگرایی',
    pdfPages: '۸',
    label: 'دیریکله',
    formula: '\\frac{f(x^+)+f(x^-)}{2}',
  },
];

test('filterFlashcards filters by module and status cleanly', () => {
  const ratings = { c1: 'easy' as const, c2: 'hard' as const };
  assert.equal(filterFlashcards(MOCK_CARDS, ratings, 'all', 'all').length, 3);
  assert.equal(filterFlashcards(MOCK_CARDS, ratings, 'all', 'review').length, 2);
  assert.equal(filterFlashcards(MOCK_CARDS, ratings, 'all', 'hard').length, 1);
  assert.equal(filterFlashcards(MOCK_CARDS, ratings, 'all', 'unseen').length, 1);
  assert.equal(
    filterFlashcards(MOCK_CARDS, ratings, 'module_2_fourier_series', 'all').length,
    2
  );
});

test('summarizeFlashcardRatings calculates counts and mastery percent', () => {
  const s = summarizeFlashcardRatings(MOCK_CARDS, {
    c1: 'easy',
    c2: 'medium',
  });
  assert.equal(s.total, 3);
  assert.equal(s.easy, 1);
  assert.equal(s.medium, 1);
  assert.equal(s.unseen, 1);
  assert.equal(s.masteryPercent, 33);
});

test('shuffleFlashcards keeps all items and normalizeFlashcardRatings drops invalid entries', () => {
  const out = shuffleFlashcards([1, 2, 3, 4], () => 0.25);
  assert.equal(out.length, 4);
  assert.deepEqual(
    normalizeFlashcardRatings({ a: 'easy', b: 'bad', c: 123 }),
    { a: 'easy' }
  );
});
