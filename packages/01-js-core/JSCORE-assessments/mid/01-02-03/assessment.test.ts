import { describe, expect, it } from 'vitest';
import {
  Article,
  normalizeTitle,
  truncateText,
  summarizeByCategory,
} from './assessment';

const articles: readonly Article[] = [
  {
    category: 'news',
    title: '  Hello   World  ',
  },
  {
    category: 'tutorial',
    title: 'TypeScript Basics',
  },
  {
    category: 'news',
    title: 'Local\tUpdates\nToday',
  },
];
const output = {
  news: {
    count: 2,
    titles: ['Hello World', 'Local Updates Today'],
  },
  tutorial: {
    count: 1,
    titles: ['TypeScript Basics'],
  },
};
// summarizeByCategory(articles, 12);
/**


Requirements:
maxTitleLength must be a non-negative integer; otherwise throw RangeError.
Normalize each title by trimming surrounding whitespace and collapsing every whitespace run—including tabs and newlines—to one space.
If a normalized title exceeds maxTitleLength, truncate it using '…', with the ellipsis included in the limit.
A truncated title must never exceed maxTitleLength. When the limit is 0, the title becomes ''.
Group articles by their exact category without normalizing the category.
Each summary contains the category’s count and titles in input order.
Categories may be any string, including 'constructor', 'toString', and '__proto__'. They must become safe own enumerable properties.
The returned object must retain Object.prototype as its prototype.
Do not mutate the input array or its articles.
Empty input returns {}.
Write at least six tests covering normal behavior and significant boundaries. Do not import your earlier exercise implementations.
 */

describe('helpers function ', () => {
  it('should normalize the text', () => {
    expect(normalizeTitle('  Hello   World  ')).toBe('Hello World');
    expect(normalizeTitle('Local\tUpdates\nToday')).toBe('Local Updates Today');
  });
  it('truncate the text', () => {
    expect(truncateText('abcdef', 5)).toBe('abcd…');
  });
  it('should not exceed the maxTitleLength', () => {
    expect(truncateText('Title', 0)).toBe('');
  });

  it('should not truncate the maxTitleLength', () => {
    expect(truncateText('Hello', 5)).toBe('Hello');
  });
});

describe('summarizeByCategory function', () => {
  it(' maxTitleLength must be a non-negative integer', () => {
    expect(() => summarizeByCategory(articles, -1)).toThrow(RangeError);
    expect(() => summarizeByCategory(articles, 0.5)).toThrow(RangeError);
  });
  it('should group the articles', () => {
    expect(summarizeByCategory(articles, 20)).toEqual(output);
  });
});
