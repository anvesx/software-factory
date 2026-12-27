/** The plan as one Markdown file that a person can read from start to end. */
import type { Plan, TestFile } from '#contracts/handoff/evidence.ts';
import { studyText } from './study-text.ts';

export type PlanParts = {
  ticketId: string;
  title: string;
  goal: string;
  outOfScope: string[];
  cause: string;
  plan: Plan;
  visible: TestFile[];
  hiddenCount: number;
};

export function planText(parts: PlanParts): string {
  const lines: string[] = [];
  lines.push(`# Plan for ${parts.ticketId}: ${parts.title}`, '');

  if (parts.plan.study) {
    lines.push(...studyText(parts, parts.plan.study));
  } else {
    if (parts.goal) lines.push('## Goal', '', parts.goal, '');
    if (parts.cause) lines.push('## Cause', '', parts.cause, '');
    lines.push('## What will change', '', parts.plan.summary, '');
    lines.push('## Steps', '');
    for (const [i, step] of parts.plan.steps.entries()) lines.push(`${i + 1}. ${step}`);
    lines.push('');
    lines.push('## Files that may change', '');
    for (const p of parts.plan.paths) lines.push(`- \`${p}\``);
  }

  if (parts.outOfScope.length > 0) {
    lines.push('', '## Out of scope', '');
    for (const item of parts.outOfScope) lines.push(`- ${item}`);
  }
  if (parts.visible.length > 0 || parts.hiddenCount > 0) {
    lines.push('', '## Tests that must pass');
    for (const test of parts.visible) {
      const f = fence(test.content);
      const code = test.content.endsWith('\n') ? test.content : `${test.content}\n`;
      lines.push('', `### \`${test.path}\``, '', f, code.slice(0, -1), f);
    }
    lines.push('');
    if (parts.hiddenCount === 1) {
      lines.push('1 more test file stays hidden from the builder, so it is not shown here.');
    } else if (parts.hiddenCount > 1) {
      lines.push(
        `${parts.hiddenCount} more test files stay hidden from the builder, so they are not shown here.`,
      );
    }
  }
  return `${lines.join('\n')}\n`;
}

function fence(content: string): string {
  let length = 3;
  const match = content.match(/`{3,}/g);
  if (match) {
    const longest = Math.max(...match.map((s) => s.length));
    length = Math.max(length, longest + 1);
  }
  return '`'.repeat(length);
}
