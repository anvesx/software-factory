/** What the plan found in the code, each finding with the places it was read from. */
import type { Source } from '#contracts/handoff/plan-study.ts';
import { quoteInline } from './code-marks.ts';

export function formatFinding(says: string, sources: Source[]): string {
  return `- ${says}\n${formatSources(sources)}`;
}

export function formatSources(sources: Source[]): string {
  return sources.length === 0 ? 'None found.\n' : sources.map(sourceLine).join('');
}

function sourceLine(source: Source): string {
  const kind = 'commit' in source ? 'Change ' : '';
  return `  - ${kind}\`${sourceId(source)}\`: ${quoteInline(source.quote)}\n`;
}

/** A place in a file, or the short form of a commit. */
function sourceId(source: Source): string {
  return 'path' in source ? `${source.path}:${source.line}` : source.commit.slice(0, 10);
}
