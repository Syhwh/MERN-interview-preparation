import { describe, expect, it } from 'vitest';
import { summarizeByCategory } from './assessment';

/**
 * Evaluator-owned tests added by Codex.
 *
 * These intentionally remain separate from assessment.test.ts so the student's
 * original tests are preserved and can be compared with additional contract cases.
 */
describe('assessment evaluator cases', () => {
  it('keeps a normalized title whose length is exactly the maximum', () => {
    expect(
      summarizeByCategory([{ category: 'news', title: 'hello' }], 5),
    ).toEqual({ news: { count: 1, titles: ['hello'] } });
  });

  it('handles zero and empty input through the public API', () => {
    expect(summarizeByCategory([{ category: 'news', title: 'hello' }], 0)).toEqual({
      news: { count: 1, titles: [''] },
    });
    expect(summarizeByCategory([], 4)).toEqual({});
  });

  it('safely creates prototype-colliding category properties', () => {
    const result = summarizeByCategory(
      [
        { category: '__proto__', title: 'first' },
        { category: 'constructor', title: 'second' },
        { category: 'toString', title: 'third' },
      ],
      20,
    );

    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(Object.hasOwn(result, '__proto__')).toBe(true);
    expect(Object.hasOwn(result, 'constructor')).toBe(true);
    expect(Object.hasOwn(result, 'toString')).toBe(true);
    expect(result.__proto__).toEqual({ count: 1, titles: ['first'] });
  });

  it('preserves input order and does not mutate frozen input', () => {
    const articles = Object.freeze([
      Object.freeze({ category: 'x', title: ' first ' }),
      Object.freeze({ category: 'x', title: ' second ' }),
    ]);

    expect(summarizeByCategory(articles, 20)).toEqual({
      x: { count: 2, titles: ['first', 'second'] },
    });
  });
});
