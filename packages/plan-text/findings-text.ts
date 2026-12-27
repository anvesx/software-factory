/** Helpers to format findings and sources for Spec Kit. */
import type { Source } from '#contracts/handoff/plan-study.ts';

/**
 * Format a source for output.
 * Returns `path:line` for file sources or the first 10 chars of commit for commit sources.
 */
export function sourceId(source: Source): string {
  if ('path' in source) {
    return `${source.path}:${source.line}`;
  }
  return source.commit.slice(0, 10);
}

/**
 * Quote a string to be displayed inline as code.
 * Uses backticks with length one more than any backtick run inside,
 * with one space each side only when there's a backtick.
 */
export function quoteInline(text: string): string {
  const backtickRuns = text.match(/`+/g);
  let length = 1;
  if (backtickRuns) {
    const longest = Math.max(...backtickRuns.map((s) => s.length));
    length = Math.max(length, longest + 1);
  }
  const ticks = '`'.repeat(length);
  const hasBacktick = text.includes('`');
  const space = hasBacktick ? ' ' : '';
  return `${ticks}${space}${text}${space}${ticks}`;
}

/**
 * Format a list of sources, one per line, indented by 2 spaces.
 * Empty lists return `None found.\n`.
 */
export function formatSources(sources: Source[]): string {
  if (sources.length === 0) {
    return 'None found.\n';
  }
  const lines: string[] = [];
  for (const source of sources) {
    const id = sourceId(source);
    if ('commit' in source) {
      lines.push(`  - Change \`${id}\`: ${quoteInline(source.quote)}\n`);
    } else {
      lines.push(`  - \`${id}\`: ${quoteInline(source.quote)}\n`);
    }
  }
  return lines.join('');
}

/**
 * Format a finding with its sources.
 */
export function formatFinding(says: string, sources: Source[]): string {
  return `- ${says}\n${formatSources(sources)}`;
}
