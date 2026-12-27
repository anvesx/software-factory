/** The "At a glance" table at the top of the pull request. */
import type { Facts } from './facts.ts';
import { cell, clause } from './safe.ts';

/** The ticket's own "Why" part, or the goal when that says more than the first line does. */
const whyText = ({ ticket, intent, plan }: Facts): string => {
  const own = `\n${ticket.body}`
    .split(/\r?\n## Why[ \t]*\r?\n/)[1]
    ?.split(/^## /m)[0]
    ?.trim();
  if (own) return own;
  const goal = intent?.goal ?? '';
  return clause(goal) === clause(plan?.summary ?? '') ? '' : goal;
};

const checksText = (checks: Facts['checks']): string => {
  if (checks.length === 0) return 'none recorded';
  const passed = checks.filter((c) => c.passed).length;
  return `${passed} of ${checks.length} passed`;
};

export const topTable = (facts: Facts): string => {
  const rows = [
    `| Ticket | ${cell(facts.ticket.id)}: ${cell(facts.ticket.title)} (${cell(facts.ticket.type)}) |`,
  ];
  const why = whyText(facts);
  if (why) rows.push(`| Why | ${cell(why)} |`);
  const code = facts.changes.filter(
    (c) => !facts.visible?.files.some((f) => f.path === c.path),
  ).length;
  const test = facts.visible?.files.length ?? 0;
  rows.push(
    `| Size | ${code} file${code === 1 ? '' : 's'} of code${test ? `, ${test} test file${test === 1 ? '' : 's'}` : ''} |`,
  );
  rows.push(`| Checks | ${checksText(facts.checks)} |`);
  rows.push('| Your part | Follow "How to review this", then approve the merge in the factory |');
  return `| At a glance | |\n|---|---|\n${rows.join('\n')}`;
};
