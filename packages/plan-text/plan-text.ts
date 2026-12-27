/** The plan as one Markdown file that a person can read from start to end. */
import type { Plan, TestFile } from '#contracts/handoff/evidence.ts';
import { testsPart } from './parts/tests-part.ts';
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
  const { plan } = parts;
  const lines = [
    `# Plan for ${parts.ticketId}: ${parts.title}`,
    '',
    ...(plan.study ? studyText(parts, plan.study) : shortPlan(parts)),
    ...outOfScopePart(parts.outOfScope),
    ...testsPart(parts.visible, parts.hiddenCount),
  ];
  return `${lines.join('\n')}\n`;
}

/** Plans made before the study of the code existed have only these parts. */
function shortPlan({ goal, cause, plan }: PlanParts): string[] {
  return [
    ...section('Goal', goal),
    ...section('Cause', cause),
    '## What will change',
    '',
    plan.summary,
    '',
    '## Steps',
    '',
    ...plan.steps.map((step, index) => `${index + 1}. ${step}`),
    '',
    '## Files that may change',
    '',
    ...plan.paths.map((path) => `- \`${path}\``),
  ];
}

function section(title: string, text: string): string[] {
  return text ? [`## ${title}`, '', text, ''] : [];
}

function outOfScopePart(items: string[]): string[] {
  if (items.length === 0) return [];
  return ['', '## Out of scope', '', ...items.map((item) => `- ${item}`)];
}
