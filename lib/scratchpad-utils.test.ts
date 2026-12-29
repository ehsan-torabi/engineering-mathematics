import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveScratchpadColor,
  getScratchpadScopeKey,
  getScratchpadScopeLabel,
  normalizeScratchpadStore,
  createCoordinateAxisStrokes,
  pushStroke,
  undoStroke,
  redoStroke,
  createInitialHistory,
} from './scratchpad-utils.ts';

test('resolveScratchpadColor resolves CSS vars and palette ids to concrete hex', () => {
  assert.equal(resolveScratchpadColor('var(--chart-accent)', false), '#0284c7');
  assert.equal(resolveScratchpadColor('var(--chart-accent)', true), '#38bdf8');
  assert.equal(resolveScratchpadColor('red', false), '#dc2626');
  assert.equal(resolveScratchpadColor('red', true), '#f87171');
  assert.equal(resolveScratchpadColor('#123abc', false), '#123abc');
  // Unknown CSS var falls back cleanly instead of passing var(...) to Canvas 2D
  assert.ok(!resolveScratchpadColor('var(--unknown)', false).startsWith('var('));
});

test('getScratchpadScopeKey maps app routes to stable per-lesson keys', () => {
  assert.equal(getScratchpadScopeKey('/'), 'home');
  assert.equal(getScratchpadScopeKey('/exams?paper=1'), 'exams');
  assert.equal(getScratchpadScopeKey('/module/m1_fourier'), 'module:m1_fourier');
  assert.equal(
    getScratchpadScopeKey('/module/m1_fourier/lesson/3'),
    'module:m1_fourier:lesson:3'
  );
  assert.equal(
    getScratchpadScopeKey('/module/m1_fourier/examples/2/'),
    'module:m1_fourier:examples:2'
  );
  assert.equal(getScratchpadScopeLabel('module:m1_fourier:lesson:3'), 'درس 3');
});

test('normalizeScratchpadStore drops invalid strokes and preserves valid ones', () => {
  const store = normalizeScratchpadStore({
    home: [
      { id: 'ok', tool: 'pen', color: 'blue', size: 3, points: [{ x: 1, y: 2 }] },
      { id: 'bad', tool: 'laser', color: 'red', size: 3, points: [{ x: 1, y: 2 }] },
      { id: 'empty', tool: 'pen', color: 'red', size: 3, points: [] },
    ],
    emptyPage: 'not-an-array',
  });
  assert.equal(store.home.length, 1);
  assert.equal(store.home[0].id, 'ok');
  assert.equal(store.emptyPage, undefined);
});

test('axis stamp and undo/redo history work cleanly', () => {
  const strokes = createCoordinateAxisStrokes(100, 100, 80, 'slate');
  assert.equal(strokes.length, 6);
  let h = createInitialHistory();
  h = pushStroke(h, strokes[0]);
  h = pushStroke(h, strokes[1]);
  assert.equal(h.present.length, 2);
  h = undoStroke(h);
  assert.equal(h.present.length, 1);
  h = redoStroke(h);
  assert.equal(h.present.length, 2);
});
