export type ScratchpadTool = 'pen' | 'highlighter' | 'line' | 'eraser';

export type ScratchpadBackdrop = 'transparent' | 'grid' | 'whiteboard';

export interface Point2D {
  x: number;
  y: number;
}

export interface StrokeRecord {
  id: string;
  tool: ScratchpadTool;
  color: string;
  size: number;
  points: Point2D[];
}

export interface HistoryState {
  past: StrokeRecord[][];
  present: StrokeRecord[];
  future: StrokeRecord[][];
}

export type ScratchpadInkId = 'slate' | 'blue' | 'red' | 'emerald' | 'amber';

export interface ScratchpadInkOption {
  id: ScratchpadInkId;
  cssVar: string;
  lightHex: string;
  darkHex: string;
  label: string;
}

/**
 * Single palette source shared by UI swatches and Canvas 2D rendering.
 * HTML5 Canvas 2D ignores CSS `var(...)` strings, so every token keeps
 * explicit light/dark hex fallbacks for drawing and PNG export.
 */
export const SCRATCHPAD_INK_OPTIONS: ScratchpadInkOption[] = [
  {
    id: 'slate',
    cssVar: 'var(--chart-axis)',
    lightHex: '#334155',
    darkHex: '#e2e8f0',
    label: 'مشکی / خاکستری',
  },
  {
    id: 'blue',
    cssVar: 'var(--chart-accent)',
    lightHex: '#0284c7',
    darkHex: '#38bdf8',
    label: 'آبی مهندسی',
  },
  {
    id: 'red',
    cssVar: 'var(--chart-danger)',
    lightHex: '#dc2626',
    darkHex: '#f87171',
    label: 'قرمز',
  },
  {
    id: 'emerald',
    cssVar: 'var(--chart-ok)',
    lightHex: '#059669',
    darkHex: '#34d399',
    label: 'سبز',
  },
  {
    id: 'amber',
    cssVar: 'var(--chart-warn)',
    lightHex: '#d97706',
    darkHex: '#fbbf24',
    label: 'نارنجی',
  },
];

export const SCRATCHPAD_STORAGE_KEY = 'eng_math_scratchpad_v1';

/**
 * Resolve a stored ink color (legacy `var(--chart-*)`, palette id, or hex)
 * into a concrete CSS color string that Canvas 2D can actually paint.
 */
export function resolveScratchpadColor(
  color: string,
  isDark = false
): string {
  const trimmed = (color || '').trim();
  const match = SCRATCHPAD_INK_OPTIONS.find(
    (opt) => opt.id === trimmed || opt.cssVar === trimmed
  );
  if (match) {
    return isDark ? match.darkHex : match.lightHex;
  }
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(rgba?|hsla?)\(/i.test(trimmed)) {
    return trimmed;
  }
  return isDark ? '#38bdf8' : '#0284c7';
}

/**
 * Normalize a Next.js pathname into a stable per-lesson / per-page storage key.
 */
export function getScratchpadScopeKey(pathname?: string | null): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const lessonMatch = clean.match(/^\/module\/([^/]+)\/lesson\/([^/]+)$/);
  if (lessonMatch) {
    return `module:${decodeURIComponent(lessonMatch[1])}:lesson:${decodeURIComponent(lessonMatch[2])}`;
  }
  const exMatch = clean.match(/^\/module\/([^/]+)\/examples\/([^/]+)$/);
  if (exMatch) {
    return `module:${decodeURIComponent(exMatch[1])}:examples:${decodeURIComponent(exMatch[2])}`;
  }
  const modMatch = clean.match(/^\/module\/([^/]+)$/);
  if (modMatch) {
    return `module:${decodeURIComponent(modMatch[1])}`;
  }
  if (clean === '/exams') return 'exams';
  if (clean === '/formulas') return 'formulas';
  if (clean === '/flashcards') return 'flashcards';
  if (clean === '/about') return 'about';
  return 'home';
}

export function getScratchpadScopeLabel(scopeKey: string): string {
  if (scopeKey === 'home') return 'نقشه دوره';
  if (scopeKey === 'exams') return 'بانک امتحانات';
  if (scopeKey === 'formulas') return 'برگه فرمول‌ها';
  if (scopeKey === 'flashcards') return 'فلش‌کارت‌ها';
  if (scopeKey === 'about') return 'درباره';
  const lessonMatch = scopeKey.match(/^module:([^:]+):lesson:(.+)$/);
  if (lessonMatch) return `درس ${lessonMatch[2]}`;
  const exMatch = scopeKey.match(/^module:([^:]+):examples:(.+)$/);
  if (exMatch) return `مثال ${exMatch[2]}`;
  if (scopeKey.startsWith('module:')) return 'نمای فصل';
  return 'صفحه فعلی';
}

export type ScratchpadStore = Record<string, StrokeRecord[]>;

function isValidPoint(p: unknown): p is Point2D {
  if (!p || typeof p !== 'object') return false;
  const obj = p as Record<string, unknown>;
  return (
    typeof obj.x === 'number' &&
    Number.isFinite(obj.x) &&
    typeof obj.y === 'number' &&
    Number.isFinite(obj.y)
  );
}

function isValidTool(t: unknown): t is ScratchpadTool {
  return t === 'pen' || t === 'highlighter' || t === 'line' || t === 'eraser';
}

export function sanitizeStrokes(raw: unknown): StrokeRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: StrokeRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.id !== 'string' ||
      !isValidTool(obj.tool) ||
      typeof obj.color !== 'string' ||
      typeof obj.size !== 'number' ||
      !Number.isFinite(obj.size) ||
      obj.size <= 0 ||
      !Array.isArray(obj.points)
    ) {
      continue;
    }
    const points = obj.points.filter(isValidPoint);
    if (points.length === 0) continue;
    valid.push({
      id: obj.id,
      tool: obj.tool,
      color: obj.color,
      size: obj.size,
      points,
    });
  }
  return valid;
}

export function normalizeScratchpadStore(raw: unknown): ScratchpadStore {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ScratchpadStore = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const strokes = sanitizeStrokes(v);
    if (strokes.length > 0) {
      out[k] = strokes;
    }
  }
  return out;
}

export function createInitialHistory(initialStrokes: StrokeRecord[] = []): HistoryState {
  return {
    past: [],
    present: initialStrokes,
    future: [],
  };
}

export function pushStroke(state: HistoryState, stroke: StrokeRecord): HistoryState {
  if (stroke.points.length === 0) return state;
  return {
    past: [...state.past, state.present],
    present: [...state.present, stroke],
    future: [],
  };
}

export function undoStroke(state: HistoryState): HistoryState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const newPast = state.past.slice(0, state.past.length - 1);
  return {
    past: newPast,
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoStroke(state: HistoryState): HistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  const newFuture = state.future.slice(1);
  return {
    past: [...state.past, state.present],
    present: next,
    future: newFuture,
  };
}

export function clearStrokes(state: HistoryState): HistoryState {
  if (state.present.length === 0) return state;
  return {
    past: [...state.past, state.present],
    present: [],
    future: [],
  };
}

/**
 * Generate a 2D coordinate axis stamp (horizontal and vertical lines with small arrows)
 * centered at (cx, cy) with given half-span. Uses palette id or concrete hex so Canvas 2D paints cleanly.
 */
export function createCoordinateAxisStrokes(
  cx: number,
  cy: number,
  span = 110,
  color = 'slate'
): StrokeRecord[] {
  const now = Date.now();
  const arrow = 9;
  return [
    {
      id: `axis-x-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx - span, y: cy },
        { x: cx + span, y: cy },
      ],
    },
    {
      id: `axis-x-ar1-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx + span - arrow, y: cy - arrow * 0.6 },
        { x: cx + span, y: cy },
      ],
    },
    {
      id: `axis-x-ar2-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx + span - arrow, y: cy + arrow * 0.6 },
        { x: cx + span, y: cy },
      ],
    },
    {
      id: `axis-y-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx, y: cy + span },
        { x: cx, y: cy - span },
      ],
    },
    {
      id: `axis-y-ar1-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx - arrow * 0.6, y: cy - span + arrow },
        { x: cx, y: cy - span },
      ],
    },
    {
      id: `axis-y-ar2-${now}`,
      tool: 'line',
      color,
      size: 2,
      points: [
        { x: cx + arrow * 0.6, y: cy - span + arrow },
        { x: cx, y: cy - span },
      ],
    },
  ];
}
