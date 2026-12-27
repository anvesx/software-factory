/** The "What changed and why" and "How to review this" sections of the pull request. */

import { quoteInline } from '#packages/plan-text/findings-text.ts';
import type { Facts } from './facts.ts';
import { clause, safe } from './safe.ts';

const statusWord = (s: string): string => {
  if (s === 'A') return 'added';
  if (s === 'D') return 'deleted';
  if (s === 'R') return 'renamed';
  return 'changed';
};

const testPaths = (facts: Facts): string[] => {
  const vis = facts.visible;
  if (!vis || vis.files.length === 0) return [];
  const paths = vis.files.map((f) => f.path);
  const ok = paths.every((p) => /^[\w./@-]+$/.test(p));
  return ok ? paths : [];
};

export function reviewSection(facts: Facts): string {
  const lines: string[] = ['## What changed and why'];
  if (facts.diagnosis) lines.push('', `**Before:** ${safe(facts.diagnosis.cause)}`);
  if (facts.plan) lines.push('', `**Now:** ${safe(facts.plan.summary)}`);
  lines.push('');
  const changes = facts.changes.map((c) => {
    const word = statusWord(c.status);
    const vis = facts.visible?.files.some((f) => f.path === c.path)
      ? ' (test written by the factory before the code)'
      : '';
    return `- ${word} ${quoteInline(c.path)}${vis}`;
  });
  lines.push(...changes);
  lines.push('', '## How to review this', '');
  const testFileSet = new Set(facts.visible?.files.map((f) => f.path) ?? []);
  const codeFiles = facts.changes
    .filter((c) => c.status !== 'D' && !testFileSet.has(c.path))
    .map((c) => c.path);
  const tests = testPaths(facts);
  const step = (n: number, text: string) => lines.push(`${n}. ${text}`);
  let n = 1;
  if (codeFiles.length > 0)
    step(n++, `Read the code: ${codeFiles.map((p) => quoteInline(p)).join(', ')}.`);
  if (facts.visible && facts.visible.files.length > 0) {
    step(
      n++,
      `Read the examples it had to meet: ${facts.visible.files.map((f) => quoteInline(f.path)).join(', ')}.`,
    );
  }
  if (facts.plan?.study?.risks.length) {
    step(n++, "Look hardest at these risks. Each has the planner's answer:");
    for (const r of facts.plan.study.risks)
      lines.push(`   - ${clause(r.risk)}. **Answer:** ${safe(r.answer)}`);
  }
  if (facts.plan?.study?.edgeCases.length) {
    step(n++, 'Ask whether the tests cover these edge cases from the plan:');
    for (const e of facts.plan.study.edgeCases) lines.push(`   - ${safe(e)}`);
  }
  if (tests.length > 0) {
    step(n++, 'Run the tests on your own machine:');
    lines.push(
      '',
      '```bash',
      `git fetch origin factory/${facts.ticket.id} && git switch --detach FETCH_HEAD`,
    );
    lines.push(`${facts.testFiles.join(' ')} ${tests.join(' ')}`, '```');
  }
  return lines.join('\n');
}
