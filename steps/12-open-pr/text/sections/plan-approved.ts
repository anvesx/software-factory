/** Describes the plan a person approved and the guidance that shaped it. */
import type { Facts } from '../facts.ts';
import { clause, safe } from '../safe.ts';

type Lines = string[];
type Plan = NonNullable<Facts['plan']>;

export function approvedPlanLines(facts: Facts): Lines {
  if (!facts.plan) return [];
  const lines = [
    '',
    '## The plan',
    '',
    'A person approved this plan and its tests in the factory before any code was written.',
  ];
  addRequirements(lines, facts.plan);
  addSteps(lines, facts.plan);
  addChoices(lines, facts.plan);
  addComments(lines, facts);
  addNotes(lines, facts);
  addAssumptions(lines, facts.plan);
  return lines;
}

function addRequirements(lines: Lines, plan: Plan) {
  const requirements = plan.study?.requirements ?? [];
  if (requirements.length === 0) return;
  lines.push('', '**It must**');
  for (const requirement of requirements) lines.push(`- ${safe(requirement)}`);
}

function addSteps(lines: Lines, plan: Plan) {
  if (plan.steps.length === 0) return;
  lines.push('', '**Steps**', ...plan.steps.map((step, index) => `${index + 1}. ${safe(step)}`));
}

function addChoices(lines: Lines, plan: Plan) {
  const choices = plan.study?.choices ?? [];
  if (choices.length === 0) return;
  lines.push('', '**Choices**');
  for (const choice of choices) {
    lines.push(
      `- ${clause(choice.decision)}. **Why:** ${clause(choice.why)}. **Not chosen:** ${safe(choice.rejected)}`,
    );
  }
}

function addComments(lines: Lines, facts: Facts) {
  if (facts.comments.length === 0) return;
  lines.push('', '**What people asked for while planning**');
  for (const comment of facts.comments)
    lines.push(`- On "${safe(comment.section)}": ${safe(comment.text)}`);
}

function addNotes(lines: Lines, facts: Facts) {
  if (facts.notes.length === 0) return;
  lines.push('', '**What people told the builder**');
  for (const note of facts.notes) lines.push(`- ${safe(note.text)}`);
}

function addAssumptions(lines: Lines, plan: Plan) {
  const assumptions = plan.study?.assumptions ?? [];
  if (assumptions.length === 0) return;
  lines.push('', '**Assumed**');
  for (const assumption of assumptions) lines.push(`- ${safe(assumption)}`);
}
