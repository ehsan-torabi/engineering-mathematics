'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CURRICULUM_MODULES, ModuleId } from '@/lib/curriculum-data';
import {
  StudyProgressState,
  INITIAL_STUDY_PROGRESS,
  CourseProgressReport,
  ModuleMasterySummary,
  ExamSelfRating,
  MockExamAttempt,
  StudyBackupPayload,
  computeCourseProgress,
  normalizeStudyProgress,
  buildStudyBackup,
} from '@/lib/study-engine';
import {
  SCRATCHPAD_STORAGE_KEY,
  normalizeScratchpadStore,
} from '@/lib/scratchpad-utils';
import {
  FLASHCARD_RATINGS_STORAGE_KEY,
  normalizeFlashcardRatings,
} from '@/lib/flashcards';

const STORAGE_KEY_PROGRESS = 'eng_math_study_progress_v1';
export const STORAGE_KEY_EXAM_SEEN = 'eng_math_exam_seen_v1';

interface StudyProgressContextValue {
  progressState: StudyProgressState;
  courseProgress: CourseProgressReport;
  moduleMastery: Record<string, number>;
  bookmarks: string[];
  examRatings: Record<string, ExamSelfRating>;
  examHistory: MockExamAttempt[];
  examSeenIds: string[];
  moduleSummaryFor: (moduleId: ModuleId) => ModuleMasterySummary;
  toggleSubtopic: (subtopicId: string) => void;
  toggleExample: (exampleId: string) => void;
  toggleBookmark: (key: string) => void;
  isBookmarked: (key: string) => boolean;
  setExamRating: (questionId: string, rating: ExamSelfRating | null) => void;
  markExamSeen: (questionId: string) => void;
  selectQuizAnswer: (questionId: string, optionIdx: number) => void;
  clearQuizAnswer: (questionId: string) => void;
  resetQuizAnswers: (moduleFilter: ModuleId | 'all') => void;
  updateModuleNote: (moduleId: ModuleId, noteText: string) => void;
  recordExamAttempt: (attempt: MockExamAttempt) => void;
  clearExamHistory: () => void;
  getBackupJson: () => string;
  importBackupPayload: (payload: StudyBackupPayload) => void;
}

const StudyProgressContext =
  createContext<StudyProgressContextValue | null>(null);

function readInitialProgress(): Required<StudyProgressState> {
  if (typeof window === 'undefined') {
    return normalizeStudyProgress(INITIAL_STUDY_PROGRESS);
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_PROGRESS);
    if (saved) {
      return normalizeStudyProgress(JSON.parse(saved));
    }
  } catch {
    // Ignore storage read error
  }
  return normalizeStudyProgress(INITIAL_STUDY_PROGRESS);
}

function readInitialExamSeen(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_EXAM_SEEN);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string')))
      : [];
  } catch {
    return [];
  }
}

/**
 * Single persisted study-progress store shared by every route (home, module
 * pages, and exam bank). Keeps the same localStorage keys so existing user
 * progress survives upgrades seamlessly.
 */
export function StudyProgressProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [progressState, setProgressState] = useState<
    Required<StudyProgressState>
  >(readInitialProgress);
  const [examSeenIds, setExamSeenIds] = useState<string[]>(readInitialExamSeen);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PROGRESS,
        JSON.stringify(progressState)
      );
    } catch {
      // Ignore storage write error
    }
  }, [progressState]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_EXAM_SEEN,
        JSON.stringify(examSeenIds)
      );
    } catch {
      // Ignore storage write error
    }
  }, [examSeenIds]);

  const courseProgress = useMemo(
    () => computeCourseProgress(progressState, CURRICULUM_MODULES),
    [progressState]
  );

  const moduleMastery = useMemo(() => {
    const map: Record<string, number> = {};
    courseProgress.moduleSummaries.forEach((s) => {
      map[s.moduleId] = s.masteryPercent;
    });
    return map;
  }, [courseProgress]);

  const bookmarkSet = useMemo(
    () => new Set(progressState.bookmarks),
    [progressState.bookmarks]
  );

  const isBookmarked = useCallback(
    (key: string) => bookmarkSet.has(key),
    [bookmarkSet]
  );

  const value = useMemo<StudyProgressContextValue>(
    () => ({
      progressState,
      courseProgress,
      moduleMastery,
      bookmarks: progressState.bookmarks,
      examRatings: progressState.examRatings,
      examHistory: progressState.examHistory,
      examSeenIds,
      moduleSummaryFor: (moduleId) =>
        courseProgress.moduleSummaries.find(
          (s) => s.moduleId === moduleId
        ) || courseProgress.moduleSummaries[0],
      toggleSubtopic: (subtopicId) => {
        setProgressState((prev) => {
          const exists = prev.completedSubtopics.includes(subtopicId);
          return {
            ...prev,
            completedSubtopics: exists
              ? prev.completedSubtopics.filter((id) => id !== subtopicId)
              : [...prev.completedSubtopics, subtopicId],
          };
        });
      },
      toggleExample: (exampleId) => {
        setProgressState((prev) => {
          const exists = prev.completedExamples.includes(exampleId);
          return {
            ...prev,
            completedExamples: exists
              ? prev.completedExamples.filter((id) => id !== exampleId)
              : [...prev.completedExamples, exampleId],
          };
        });
      },
      toggleBookmark: (key) => {
        setProgressState((prev) => {
          const exists = prev.bookmarks.includes(key);
          return {
            ...prev,
            bookmarks: exists
              ? prev.bookmarks.filter((item) => item !== key)
              : [key, ...prev.bookmarks],
          };
        });
      },
      isBookmarked,
      setExamRating: (questionId, rating) => {
        setProgressState((prev) => {
          const nextRatings = { ...prev.examRatings };
          if (rating === null || nextRatings[questionId] === rating) {
            delete nextRatings[questionId];
          } else {
            nextRatings[questionId] = rating;
          }
          return {
            ...prev,
            examRatings: nextRatings,
          };
        });
      },
      markExamSeen: (questionId) => {
        setExamSeenIds((prev) =>
          prev.includes(questionId) ? prev : [...prev, questionId]
        );
      },
      selectQuizAnswer: (questionId, optionIdx) => {
        setProgressState((prev) => ({
          ...prev,
          quizAnswers: {
            ...prev.quizAnswers,
            [questionId]: optionIdx,
          },
        }));
      },
      clearQuizAnswer: (questionId) => {
        setProgressState((prev) => {
          if (!(questionId in prev.quizAnswers)) return prev;
          const nextAnswers = { ...prev.quizAnswers };
          delete nextAnswers[questionId];
          return { ...prev, quizAnswers: nextAnswers };
        });
      },
      resetQuizAnswers: (moduleFilter) => {
        if (moduleFilter === 'all') {
          setProgressState((prev) => ({ ...prev, quizAnswers: {} }));
          return;
        }
        const targetMod = CURRICULUM_MODULES.find(
          (m) => m.id === moduleFilter
        );
        if (!targetMod) return;
        const qIds = new Set(targetMod.practiceQuestions.map((q) => q.id));
        setProgressState((prev) => {
          const nextAnswers = { ...prev.quizAnswers };
          qIds.forEach((id) => {
            delete nextAnswers[id];
          });
          return { ...prev, quizAnswers: nextAnswers };
        });
      },
      updateModuleNote: (moduleId, noteText) => {
        setProgressState((prev) => ({
          ...prev,
          moduleNotes: {
            ...prev.moduleNotes,
            [moduleId]: noteText,
          },
        }));
      },
      recordExamAttempt: (attempt) => {
        setProgressState((prev) => ({
          ...prev,
          examHistory: [attempt, ...prev.examHistory].slice(0, 50),
        }));
      },
      clearExamHistory: () => {
        setProgressState((prev) => ({ ...prev, examHistory: [] }));
      },
      getBackupJson: () => {
        let scratchpad = undefined;
        let flashcardRatings = undefined;
        if (typeof window !== 'undefined') {
          try {
            const rawPad = window.localStorage.getItem(SCRATCHPAD_STORAGE_KEY);
            if (rawPad) scratchpad = normalizeScratchpadStore(JSON.parse(rawPad));
          } catch {
            // Ignore read error
          }
          try {
            const rawCards = window.localStorage.getItem(FLASHCARD_RATINGS_STORAGE_KEY);
            if (rawCards) flashcardRatings = normalizeFlashcardRatings(JSON.parse(rawCards));
          } catch {
            // Ignore read error
          }
        }
        return JSON.stringify(
          buildStudyBackup(progressState, examSeenIds, {
            scratchpad,
            flashcardRatings,
          }),
          null,
          2
        );
      },
      importBackupPayload: (payload) => {
        setProgressState(normalizeStudyProgress(payload.progress));
        setExamSeenIds(
          Array.from(
            new Set(payload.examSeenIds.filter((x) => typeof x === 'string'))
          )
        );
        if (typeof window !== 'undefined') {
          if (payload.scratchpad) {
            try {
              window.localStorage.setItem(
                SCRATCHPAD_STORAGE_KEY,
                JSON.stringify(normalizeScratchpadStore(payload.scratchpad))
              );
              window.dispatchEvent(new Event('eng-math-scratchpad-updated'));
            } catch {
              // Ignore write error
            }
          }
          if (payload.flashcardRatings) {
            try {
              window.localStorage.setItem(
                FLASHCARD_RATINGS_STORAGE_KEY,
                JSON.stringify(normalizeFlashcardRatings(payload.flashcardRatings))
              );
            } catch {
              // Ignore write error
            }
          }
        }
      },
    }),
    [progressState, courseProgress, moduleMastery, examSeenIds, isBookmarked]
  );

  return (
    <StudyProgressContext.Provider value={value}>
      {children}
    </StudyProgressContext.Provider>
  );
}

export function useStudyProgress(): StudyProgressContextValue {
  const ctx = useContext(StudyProgressContext);
  if (!ctx) {
    throw new Error(
      'useStudyProgress must be used inside <StudyProgressProvider>'
    );
  }
  return ctx;
}
