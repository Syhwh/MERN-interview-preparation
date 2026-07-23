export type Article = Readonly<{
  category: string;
  title: string;
}>;

export type CategorySummary = {
  count: number;
  titles: string[];
};

export function summarizeByCategory(
  articles: readonly Article[],
  maxTitleLength: number,
): Record<string, CategorySummary> {
  if (!Number.isInteger(maxTitleLength) || maxTitleLength < 0) {
    throw new RangeError('Value out of range');
  }
  if (!articles.length) return {};

  const grouped = new Map<string, CategorySummary>();
  for (const article of articles) {
    const summary = grouped.get(article.category);
    const normalizedText = normalizeTitle(article.title);
    const truncatedText = truncateText(normalizedText, maxTitleLength);
    if (summary) {
      summary.count += 1;
      summary.titles.push(truncatedText);
    } else {
      grouped.set(article.category, {
        count: 1,
        titles: [truncatedText],
      });
    }
  }

  return Object.fromEntries(grouped);
}

export function normalizeTitle(title: string): string {
  const regex = /\s+/g;
  const normalized = title
    .split(regex)
    .filter((word: string) => word !== '')
    .join(' ');
  return normalized;
}

export function truncateText(text: string, length: number): string {
  if (length === 0) return '';
  if (text.length <= length) return text;
  if (text.length > length) return text.slice(0, length - 1) + '…';
  return '';
}
