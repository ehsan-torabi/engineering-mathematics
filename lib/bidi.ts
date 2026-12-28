export type TextDirection = 'rtl' | 'ltr';

const RTL_LETTER_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LTR_LETTER_RE = /[A-Za-z]/g;

/**
 * Detects the dominant reading direction of a text block after stripping
 * LaTeX math, code spans/blocks, URLs, and markdown markers.
 *
 * Mixed Persian + English prose with at least 20% Persian letters stays RTL
 * so Persian sentences containing technical terms like "Fourier Transform"
 * remain cleanly anchored on the right. Pure English blocks switch to LTR.
 */
export function detectTextDirection(raw: string): TextDirection {
  if (!raw) return 'rtl';

  const stripped = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$]+\$/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#*_~>\-|]/g, ' ');

  const rtlCount = stripped.match(RTL_LETTER_RE)?.length ?? 0;
  const ltrCount = stripped.match(LTR_LETTER_RE)?.length ?? 0;

  if (rtlCount === 0 && ltrCount === 0) return 'rtl';
  if (rtlCount === 0) return 'ltr';
  if (ltrCount === 0) return 'rtl';

  return rtlCount / (rtlCount + ltrCount) >= 0.2 ? 'rtl' : 'ltr';
}

export interface BidiRun {
  kind: 'text' | 'ltr';
  text: string;
}

// Matches URLs or contiguous English/technical phrases (including hyphens,
// slashes, C++, inline numbers, and parenthesized Latin expressions).
const LTR_RUN_RE =
  /https?:\/\/[^\s<>)\]]+|[A-Za-z][A-Za-z0-9]*(?:[+\-#_./':=&][A-Za-z0-9+#_./':=&]*|\s+[A-Za-z0-9][A-Za-z0-9+\-#_./':=&]*|\s*\([A-Za-z0-9+\-#_.,/\s':=&]+\))*/g;

const TRAILING_PUNCT_RE = /[.,;:!?']+$/;

function trimTrailingUnbalancedParen(s: string): { core: string; tail: string } {
  let core = s;
  let tail = '';
  while (core.endsWith(')')) {
    const opens = (core.match(/\(/g) ?? []).length;
    const closes = (core.match(/\)/g) ?? []).length;
    if (closes > opens) {
      tail = ')' + tail;
      core = core.slice(0, -1);
    } else {
      break;
    }
  }
  return { core, tail };
}

/**
 * Splits RTL prose into plain text segments and isolated LTR runs for
 * embedded English phrases, technical terms (e.g. "Fourier Transform (FT)",
 * "C++"), and URLs. Trailing sentence punctuation is kept outside the LTR
 * run so Persian punctuation anchors at the correct end of the clause.
 */
export function splitBidiLtrRuns(text: string): BidiRun[] {
  if (!text) return [];
  if (!LTR_RUN_RE.test(text)) {
    return [{ kind: 'text', text }];
  }
  LTR_RUN_RE.lastIndex = 0;

  const runs: BidiRun[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushText = (s: string) => {
    if (!s) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.kind === 'text') {
      prev.text += s;
    } else {
      runs.push({ kind: 'text', text: s });
    }
  };

  while ((match = LTR_RUN_RE.exec(text)) !== null) {
    const start = match.index;
    const raw = match[0];

    if (start > lastIndex) {
      pushText(text.slice(lastIndex, start));
    }

    let core = raw;
    let tail = '';

    // Strip trailing sentence punctuation back into surrounding RTL text.
    const punctMatch = core.match(TRAILING_PUNCT_RE);
    if (punctMatch) {
      tail = punctMatch[0] + tail;
      core = core.slice(0, -punctMatch[0].length);
    }

    const balanced = trimTrailingUnbalancedParen(core);
    core = balanced.core;
    tail = balanced.tail + tail;

    // Re-check trailing punctuation exposed after trimming a paren.
    const punctAfter = core.match(TRAILING_PUNCT_RE);
    if (punctAfter) {
      tail = punctAfter[0] + tail;
      core = core.slice(0, -punctAfter[0].length);
    }

    if (core) {
      runs.push({ kind: 'ltr', text: core });
    }
    if (tail) {
      pushText(tail);
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    pushText(text.slice(lastIndex));
  }

  return runs;
}
