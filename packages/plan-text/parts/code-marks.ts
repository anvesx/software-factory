/** Marks code in Markdown. The marks are longer than any backticks inside, so code can't end its own block. */

export function quoteInline(text: string): string {
  const ticks = '`'.repeat(longestRun(text) + 1);
  const space = text.includes('`') ? ' ' : '';
  return `${ticks}${space}${text}${space}${ticks}`;
}

function longestRun(text: string): number {
  const runs = text.match(/`+/g) ?? [];
  return Math.max(0, ...runs.map((run) => run.length));
}

export function fence(content: string): string {
  return '`'.repeat(Math.max(3, longestRun(content) + 1));
}
