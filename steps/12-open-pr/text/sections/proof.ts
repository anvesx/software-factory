/** Builds the proof, AI ownership and next-step sections of the pull request. */
import type { Facts } from '../facts.ts';
import { cell } from '../safe.ts';
import type { CheckGroups } from './proof-tables.ts';
import { checkGroups, resultTables } from './proof-tables.ts';

export function proofSection(facts: Facts): string {
  const groups = checkGroups(facts);
  const lines: string[] = ['## Proof that it works', ''];
  if (facts.checks.length === 0) lines.push('No checks were recorded.');
  lines.push(...proofStory(facts, groups), ...resultTables(groups));
  return lines.join('\n');
}

function proofStory(facts: Facts, groups: CheckGroups): string[] {
  const lines: string[] = [];
  let number = 1;
  if (groups.visibleNames.length > 0) {
    const required =
      facts.ticket.type === 'test-backfill'
        ? 'All of them had to pass there'
        : 'At least one had to fail there';
    lines.push(
      `${number++}. **Before the change:** the factory ran the example tests on the old code. ${required}, or the run would have stopped.`,
    );
    lines.push(
      `${number++}. **After the change:** the results below are for exactly the files in this pull request.`,
    );
  }
  if (groups.hiddenChecks.length > 0) {
    const passed = groups.hiddenChecks.filter((check) => check.passed).length;
    lines.push(
      `${number}. **Tests the builder never saw:** ${passed} of ${groups.hiddenChecks.length} passed. A different AI wrote them. They stay hidden, so they are only counted here.`,
    );
  }
  return lines;
}

export function whichAiSection(facts: Facts): string {
  const lines: string[] = ['## Which AI did what', '', '| Work | Done by |', '|---|---|'];
  lines.push(`| Code | ${cell(facts.patch.worker)} |`);
  if (facts.visible) lines.push(`| Example tests | ${cell(facts.visible.worker)} |`);
  if (facts.hidden) lines.push(`| Hidden tests | ${cell(facts.hidden.worker)} |`);
  lines.push('| Approving the plan | a person |');
  return lines.join('\n');
}

export function nextSection(): string {
  return [
    '## What happens next',
    '',
    '1. An AI reviewer reads this change and leaves a comment here.',
    '2. A person with the owner role, other than the one who asked for the ticket, approves the merge: in the factory, or with an approving review here. A review counts only for the commit the factory checked.',
  ].join('\n');
}
