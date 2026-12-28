'use client';

import React, { useMemo, useState } from 'react';
import { BrainCircuit, ChevronDown } from 'lucide-react';
import MathFormula, { MathText } from '@/components/MathFormula';
import { detectTextDirection, type TextDirection } from '@/lib/bidi';

/**
 * Lightweight markdown renderer for AI chat replies and user messages.
 *
 * Handles exactly the structure math tutors emit: fenced code blocks
 * (```lang ... ```), display-math blocks ($$...$$), headings, bullet/ordered
 * lists, inline code, **bold**, and inline $...$ math (via MathText).
 *
 * Bidirectional rules:
 * - Fenced code blocks are extracted before math normalization and rendered
 *   strictly LTR with horizontal scrolling.
 * - Inline code and KaTeX spans are unicode-bidi isolated LTR.
 * - Headings, paragraphs, list items, and <think> reasoning detect their
 *   dominant direction via detectTextDirection so mixed Persian/English prose
 *   stays cleanly RTL while pure English blocks render LTR.
 */

type InlineSegment =
  | { kind: 'code'; text: string }
  | { kind: 'rich'; text: string };

function splitCodeSpans(line: string): InlineSegment[] {
  const parts = line.split(/(`[^`]+`)/g).filter(Boolean);
  return parts.map((part) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2
      ? { kind: 'code', text: part.slice(1, -1) }
      : { kind: 'rich', text: part }
  );
}

function InlineRich({ text, dir }: { text: string; dir: TextDirection }) {
  return (
    <>
      {splitCodeSpans(text).map((seg, segIdx) =>
        seg.kind === 'code' ? (
          <code
            key={segIdx}
            dir="ltr"
            style={{ unicodeBidi: 'isolate' }}
            className="mx-0.5 inline-block rounded bg-muted px-1.5 py-0.5 align-middle font-mono text-[11px] text-accent-deep dark:text-accent"
          >
            {seg.text}
          </code>
        ) : (
          <MathText key={segIdx} text={seg.text} dir={dir} />
        )
      )}
    </>
  );
}

type Block =
  | { type: 'math'; formula: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'heading'; level: number; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string };

function parseTextChunk(chunk: string, preserveLineBreaks: boolean): Block[] {
  const blocks: Block[] = [];
  const lines = chunk.split('\n');

  let paragraphLines: string[] = [];
  let listItems: string[] | null = null;
  let listType: 'ul' | 'ol' | null = null;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        text: paragraphLines.join(preserveLineBreaks ? '\n' : ' '),
      });
      paragraphLines = [];
    }
  };
  const flushList = () => {
    if (listItems && listItems.length > 0) {
      blocks.push({ type: listType ?? 'ul', items: listItems });
    }
    listItems = null;
    listType = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].replace(/\*+/g, ''),
      });
      continue;
    }

    const ulMatch = line.match(/^[-*•]\s+(.*)$/);
    if (ulMatch) {
      flushParagraph();
      if (listType === 'ol') flushList();
      listType = 'ul';
      (listItems ??= []).push(ulMatch[1]);
      continue;
    }

    const olMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (olMatch) {
      flushParagraph();
      if (listType === 'ul') flushList();
      listType = 'ol';
      (listItems ??= []).push(olMatch[2]);
      continue;
    }

    flushList();
    paragraphLines.push(preserveLineBreaks ? rawLine.trimEnd() : line.trim());
  }

  flushParagraph();
  flushList();
  return blocks;
}

function parseNonCodeContent(raw: string, preserveLineBreaks: boolean): Block[] {
  // Normalize alternate math delimiters only outside fenced code blocks
  const normalized = raw
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => `\n$$${inner.trim()}$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner) => `$${inner.trim()}$`);

  const segments = normalized.split(/(\$\$[\s\S]*?\$\$)/g).filter(Boolean);
  const outBlocks: Block[] = [];

  for (const seg of segments) {
    const trimmed = seg.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length >= 4) {
      const formula = trimmed.slice(2, -2).trim();
      if (formula) outBlocks.push({ type: 'math', formula });
    } else {
      outBlocks.push(...parseTextChunk(trimmed, preserveLineBreaks));
    }
  }

  return outBlocks;
}

export default function ChatMarkdown({
  content,
  preserveLineBreaks = false,
}: {
  content: string;
  preserveLineBreaks?: boolean;
}) {
  const [isThinkingOpen, setIsThinkingOpen] = useState(false);

  const { thinking, thinkingDir, blocks } = useMemo(() => {
    // 1. Extract <think> blocks (handle unclosed tag from a stopped stream)
    let thinkingText = '';
    let working = content;

    const closed = working.match(/<think>([\s\S]*?)<\/think>/g);
    if (closed) {
      for (const m of closed) {
        thinkingText += m.replace(/<\/?think>/g, '').trim() + '\n\n';
      }
      working = working.replace(/<think>[\s\S]*?<\/think>/g, '');
    }
    const unclosed = working.match(/<think>([\s\S]*)$/);
    if (unclosed) {
      thinkingText += unclosed[1].trim();
      working = working.replace(/<think>[\s\S]*$/, '');
    }

    // 2. Extract fenced code blocks BEFORE math delimiter normalization so
    //    snippets containing `$` or `\(` are never corrupted.
    const outBlocks: Block[] = [];
    const fenceRe = /```([A-Za-z0-9_+\-#.]*)[ \t]*\r?\n?([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = fenceRe.exec(working)) !== null) {
      const before = working.slice(lastIndex, match.index);
      if (before.trim()) {
        outBlocks.push(...parseNonCodeContent(before, preserveLineBreaks));
      }
      const language = (match[1] || '').trim();
      const code = (match[2] || '').replace(/\r?\n$/, '');
      if (code.length > 0 || language.length > 0) {
        outBlocks.push({ type: 'code', language, code });
      }
      lastIndex = match.index + match[0].length;
    }

    const tail = working.slice(lastIndex);
    if (tail.trim()) {
      outBlocks.push(...parseNonCodeContent(tail, preserveLineBreaks));
    }

    const trimmedThinking = thinkingText.trim();
    return {
      thinking: trimmedThinking,
      thinkingDir: detectTextDirection(trimmedThinking),
      blocks: outBlocks,
    };
  }, [content, preserveLineBreaks]);

  if (!content) return null;

  return (
    <div className="space-y-2.5">
      {thinking && (
        <div className="overflow-hidden rounded-lg border border-warn-line bg-warn-soft/60">
          <button
            type="button"
            onClick={() => setIsThinkingOpen((prev) => !prev)}
            aria-expanded={isThinkingOpen}
            className="flex w-full items-center justify-between gap-2 px-3 py-2"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-warn-ink">
              <BrainCircuit className="h-3.5 w-3.5" />
              استدلال مدل
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-warn-ink transition-transform ${
                isThinkingOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {isThinkingOpen && (
            <p
              dir={thinkingDir}
              className="animate-rise whitespace-pre-wrap border-t border-warn-line px-3 py-2 text-start text-[11px] leading-6 text-warn-ink/90"
            >
              {thinking}
            </p>
          )}
        </div>
      )}

      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <div
              key={idx}
              dir="ltr"
              className="overflow-hidden rounded-lg border border-line bg-panel text-left"
            >
              {block.language && (
                <div className="border-b border-line bg-muted/60 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-3">
                  {block.language}
                </div>
              )}
              <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px] leading-6 text-ink">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        if (block.type === 'math') {
          return (
            <MathFormula key={idx} formula={block.formula} block highlight />
          );
        }

        if (block.type === 'heading') {
          const dir = detectTextDirection(block.text);
          return (
            <p
              key={idx}
              dir={dir}
              className={`text-start font-bold text-ink ${
                block.level <= 2 ? 'text-sm' : 'text-[13px]'
              }`}
            >
              <InlineRich text={block.text} dir={dir} />
            </p>
          );
        }

        if (block.type === 'ul' || block.type === 'ol') {
          const listDir = detectTextDirection(block.items.join(' '));
          return (
            <ul key={idx} dir={listDir} className="space-y-1.5 ps-1 text-start">
              {block.items.map((item, itemIdx) => {
                const itemDir = detectTextDirection(item);
                return (
                  <li
                    key={itemIdx}
                    dir={itemDir}
                    className="flex items-start gap-2 text-start text-[13px] leading-7 text-ink-2"
                  >
                    <span
                      className={`mt-2.5 shrink-0 rounded-full ${
                        block.type === 'ol'
                          ? 'hidden'
                          : 'h-1 w-1 bg-accent'
                      }`}
                      aria-hidden="true"
                    />
                    {block.type === 'ol' && (
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-accent-soft text-[10px] font-bold tabular-nums text-accent-deep dark:text-accent">
                        {itemIdx + 1}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <InlineRich text={item} dir={itemDir} />
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        // paragraph
        const dir = detectTextDirection(block.text);
        return (
          <p
            key={idx}
            dir={dir}
            className={`text-start text-[13px] leading-8 text-ink-2 ${
              preserveLineBreaks ? 'whitespace-pre-wrap' : ''
            }`}
          >
            <InlineRich text={block.text} dir={dir} />
          </p>
        );
      })}
    </div>
  );
}
