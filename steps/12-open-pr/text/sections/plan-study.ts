/** Describes what the planner learned before choosing a plan. */
import { quoteInline } from '#packages/plan-text/parts/code-marks.ts';
import { formatSources } from '#packages/plan-text/parts/findings-text.ts';
import type { Facts } from '../facts.ts';
import { safe } from '../safe.ts';

export function studyLines(facts: Facts): string[] {
  const study = facts.plan?.study;
  if (!study) return [];
  const lines = [
    '## What the agent knew before it started',
    '',
    'Code checked that each quote below is really in the repository.',
  ];
  addToday(lines, study);
  addEarlierWork(lines, study);
  addRules(lines, study);
  addImpact(lines, study);
  return lines;
}

function addToday(lines: string[], study: NonNullable<NonNullable<Facts['plan']>['study']>) {
  if (study.today.length === 0) return;
  lines.push('', '**How the code works today**');
  for (const finding of study.today)
    lines.push(`- ${safe(finding.says)}\n${formatSources(finding.sources)}`);
}

function addEarlierWork(lines: string[], study: NonNullable<NonNullable<Facts['plan']>['study']>) {
  lines.push('', '**Already done by earlier work**');
  if (study.alreadyDone.length === 0) return void lines.push('- Nothing found.');
  for (const finding of study.alreadyDone) {
    lines.push(`- ${safe(finding.says)}\n${formatSources(finding.sources)}`);
  }
}

function addRules(lines: string[], study: NonNullable<NonNullable<Facts['plan']>['study']>) {
  if (study.rules.length === 0) return;
  lines.push('', '**Rules this change must keep**');
  for (const finding of study.rules)
    lines.push(`- ${safe(finding.says)}\n${formatSources(finding.sources)}`);
}

function addImpact(lines: string[], study: NonNullable<NonNullable<Facts['plan']>['study']>) {
  if (study.impact.length === 0) return;
  lines.push('', '**Other places this touches**');
  for (const impact of study.impact)
    lines.push(`- ${quoteInline(impact.path)}: ${safe(impact.effect)}`);
}
