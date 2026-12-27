/** Names what changed, why it changed and which files were factory tests. */
import { quoteInline } from '#packages/plan-text/parts/code-marks.ts';
import type { Facts } from '../facts.ts';
import { safe } from '../safe.ts';

export function changeLines(facts: Facts): string[] {
  const lines: string[] = ['## What changed and why'];
  if (facts.diagnosis) lines.push('', `**Before:** ${safe(facts.diagnosis.cause)}`);
  if (facts.plan) lines.push('', `**Now:** ${safe(facts.plan.summary)}`);
  lines.push('');
  for (const change of facts.changes) {
    const factoryTest = facts.visible?.files.some((file) => file.path === change.path);
    const note = factoryTest ? ' (test written by the factory before the code)' : '';
    lines.push(`- ${statusWord(change.status)} ${quoteInline(change.path)}${note}`);
  }
  return lines;
}

function statusWord(status: string): string {
  if (status === 'A') return 'added';
  if (status === 'D') return 'deleted';
  if (status === 'R') return 'renamed';
  return 'changed';
}
