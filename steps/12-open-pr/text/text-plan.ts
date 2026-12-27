/** The "What the agent knew before it started" and "The plan" sections. */

import { formatSources, quoteInline } from '#packages/plan-text/findings-text.ts';
import type { Facts } from './facts.ts';
import { clause, safe } from './safe.ts';

export function planSection(facts: Facts): string {
  const lines: string[] = [];
  if (facts.plan?.study) {
    lines.push(
      '## What the agent knew before it started',
      '',
      'Code checked that each quote below is really in the repository.',
    );
    const study = facts.plan.study;
    if (study.today.length) {
      lines.push('', '**How the code works today**');
      for (const f of study.today) lines.push(`- ${safe(f.says)}\n${formatSources(f.sources)}`);
    }
    lines.push('', '**Already done by earlier work**');
    if (study.alreadyDone.length) {
      for (const f of study.alreadyDone)
        lines.push(`- ${safe(f.says)}\n${formatSources(f.sources)}`);
    } else {
      lines.push('- Nothing found.');
    }
    if (study.rules.length) {
      lines.push('', '**Rules this change must keep**');
      for (const f of study.rules) lines.push(`- ${safe(f.says)}\n${formatSources(f.sources)}`);
    }
    if (study.impact.length) {
      lines.push('', '**Other places this touches**');
      for (const i of study.impact) lines.push(`- ${quoteInline(i.path)}: ${safe(i.effect)}`);
    }
  }
  if (facts.plan) {
    lines.push(
      '',
      '## The plan',
      '',
      'A person approved this plan and its tests in the factory before any code was written.',
    );
    if (facts.plan.study?.requirements.length) {
      lines.push('', '**It must**');
      for (const r of facts.plan.study.requirements) lines.push(`- ${safe(r)}`);
    }
    if (facts.plan.steps.length) {
      lines.push('', '**Steps**');
      lines.push(...facts.plan.steps.map((step, i) => `${i + 1}. ${safe(step)}`));
    }
    if (facts.plan.study?.choices.length) {
      lines.push('', '**Choices**');
      for (const c of facts.plan.study.choices) {
        lines.push(
          `- ${clause(c.decision)}. **Why:** ${clause(c.why)}. **Not chosen:** ${safe(c.rejected)}`,
        );
      }
    }
    if (facts.comments.length) {
      lines.push('', '**What people asked for while planning**');
      for (const c of facts.comments) lines.push(`- On "${safe(c.section)}": ${safe(c.text)}`);
    }
    if (facts.notes.length) {
      lines.push('', '**What people told the builder**');
      for (const n of facts.notes) lines.push(`- ${safe(n.text)}`);
    }
    if (facts.plan.study?.assumptions.length) {
      lines.push('', '**Assumed**');
      for (const a of facts.plan.study.assumptions) lines.push(`- ${safe(a)}`);
    }
  }
  return lines.join('\n');
}
