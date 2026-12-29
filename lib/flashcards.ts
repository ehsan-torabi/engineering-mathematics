import type { ModuleId } from './curriculum-data.ts';
import type { FormulaCatalogEntry, ExamSelfRating } from './study-engine.ts';

export type FlashcardFilterStatus = 'all' | 'review' | 'hard' | 'easy' | 'unseen';

export const FLASHCARD_RATINGS_STORAGE_KEY = 'eng_math_flashcard_ratings_v1';

export function filterFlashcards(
  cards: FormulaCatalogEntry[],
  ratings: Record<string, ExamSelfRating>,
  moduleFilter: ModuleId | 'all',
  statusFilter: FlashcardFilterStatus
): FormulaCatalogEntry[] {
  return cards.filter((card) => {
    if (moduleFilter !== 'all' && card.moduleId !== moduleFilter) {
      return false;
    }
    const rating = ratings[card.id];
    if (statusFilter === 'all') return true;
    if (statusFilter === 'unseen') return !rating;
    if (statusFilter === 'hard') return rating === 'hard';
    if (statusFilter === 'easy') return rating === 'easy';
    // 'review' = everything that isn't marked easy yet (unseen, hard, medium)
    return rating !== 'easy';
  });
}

export function shuffleFlashcards<T>(
  items: T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function summarizeFlashcardRatings(
  cards: FormulaCatalogEntry[],
  ratings: Record<string, ExamSelfRating>
): {
  total: number;
  hard: number;
  medium: number;
  easy: number;
  unseen: number;
  masteryPercent: number;
} {
  let hard = 0;
  let medium = 0;
  let easy = 0;
  let unseen = 0;

  for (const c of cards) {
    const r = ratings[c.id];
    if (r === 'hard') hard += 1;
    else if (r === 'medium') medium += 1;
    else if (r === 'easy') easy += 1;
    else unseen += 1;
  }

  const total = cards.length;
  const masteryPercent = total > 0 ? Math.round((easy / total) * 100) : 0;
  return { total, hard, medium, easy, unseen, masteryPercent };
}

export function normalizeFlashcardRatings(
  raw: unknown
): Record<string, ExamSelfRating> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, ExamSelfRating> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === 'hard' || v === 'medium' || v === 'easy') {
      out[k] = v;
    }
  }
  return out;
}
