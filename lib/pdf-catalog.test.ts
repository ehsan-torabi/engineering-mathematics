import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPdfHref,
  getPdfCatalog,
  parseFirstPageNumber,
  COURSE_PDF_ID,
} from './pdf-catalog.ts';

test('getPdfCatalog includes main course PDF plus all 10 exam PDFs', () => {
  const catalog = getPdfCatalog();
  assert.equal(catalog.length, 11);
  assert.equal(catalog[0].id, COURSE_PDF_ID);
  assert.equal(catalog[0].kind, 'course');
  assert.equal(catalog.filter((d) => d.kind === 'exam').length, 10);
});

test('parseFirstPageNumber extracts Persian and English page numbers', () => {
  assert.equal(parseFirstPageNumber('صفحات ۱۲ تا ۲۰'), 12);
  assert.equal(parseFirstPageNumber('ص 7–15'), 7);
  assert.equal(parseFirstPageNumber('بدون شماره'), null);
  assert.equal(parseFirstPageNumber(''), null);
});

test('buildPdfHref encodes Persian filenames and appends #page=N', () => {
  const href = buildPdfHref('/assets/exams/ریاضی مهندسی951.pdf', 3);
  assert.ok(href.endsWith('#page=3'));
  assert.ok(!href.includes(' '));
  assert.equal(
    buildPdfHref('/assets/aistudio/Math_Eng1404_92b5e87e.pdf', null),
    '/assets/aistudio/Math_Eng1404_92b5e87e.pdf'
  );
});
