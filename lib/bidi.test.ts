import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectTextDirection, splitBidiLtrRuns } from './bidi.ts';

describe('detectTextDirection', () => {
  it('returns rtl for pure Persian text', () => {
    assert.equal(detectTextDirection('تبدیل فوریه چیست؟'), 'rtl');
  });

  it('returns rtl for mixed Persian and English prose', () => {
    assert.equal(
      detectTextDirection('تفاوت Fourier Transform و Laplace Transform در چیست؟'),
      'rtl'
    );
    assert.equal(
      detectTextDirection('Fourier یعنی چه؟'),
      'rtl'
    );
  });

  it('returns ltr for pure English paragraphs', () => {
    assert.equal(
      detectTextDirection('The Fourier transform decomposes a function into its constituent frequencies.'),
      'ltr'
    );
  });

  it('returns rtl for math-only or empty strings', () => {
    assert.equal(detectTextDirection(''), 'rtl');
    assert.equal(detectTextDirection('$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$'), 'rtl');
    assert.equal(detectTextDirection('$e^{i\\pi} + 1 = 0$'), 'rtl');
  });

  it('ignores LaTeX commands and inline code when counting Latin letters', () => {
    assert.equal(
      detectTextDirection('با استفاده از `numpy.fft.fft` مقدار $$\\sum_{n=0}^{N-1} x_n e^{-i 2\\pi k n / N}$$ محاسبه می‌شود.'),
      'rtl'
    );
  });
});

describe('splitBidiLtrRuns', () => {
  it('returns a single text run for pure Persian', () => {
    assert.deepEqual(splitBidiLtrRuns('مشتق جزئی مرتبه دوم'), [
      { kind: 'text', text: 'مشتق جزئی مرتبه دوم' },
    ]);
  });

  it('isolates English phrases and parenthesized abbreviations inside Persian prose', () => {
    assert.deepEqual(
      splitBidiLtrRuns('از تبدیل فوریه یا Fourier Transform (FT) استفاده می‌کنیم.'),
      [
        { kind: 'text', text: 'از تبدیل فوریه یا ' },
        { kind: 'ltr', text: 'Fourier Transform (FT)' },
        { kind: 'text', text: ' استفاده می‌کنیم.' },
      ]
    );
  });

  it('keeps trailing sentence punctuation outside the LTR run', () => {
    assert.deepEqual(
      splitBidiLtrRuns('این یک تست از C++ و Python است:'),
      [
        { kind: 'text', text: 'این یک تست از ' },
        { kind: 'ltr', text: 'C++' },
        { kind: 'text', text: ' و ' },
        { kind: 'ltr', text: 'Python' },
        { kind: 'text', text: ' است:' },
      ]
    );
  });

  it('isolates URLs without swallowing trailing punctuation', () => {
    assert.deepEqual(
      splitBidiLtrRuns('مستندات در https://example.com/docs/fft. است.'),
      [
        { kind: 'text', text: 'مستندات در ' },
        { kind: 'ltr', text: 'https://example.com/docs/fft' },
        { kind: 'text', text: '. است.' },
      ]
    );
  });

  it('handles pure English as a single LTR run', () => {
    assert.deepEqual(
      splitBidiLtrRuns('Fast Fourier Transform.'),
      [
        { kind: 'ltr', text: 'Fast Fourier Transform' },
        { kind: 'text', text: '.' },
      ]
    );
  });
});
