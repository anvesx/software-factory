/** The "Proof that it works" and related sections of the pull request. */
import type { Facts } from './facts.ts';
import { cell } from './safe.ts';

export function proofSection(facts: Facts): string {
  const lines: string[] = ['## Proof that it works', ''];
  if (facts.checks.length === 0) lines.push('No checks were recorded.');
  const visibleNames = facts.visible?.names ?? [];
  const hiddenChecks = facts.checks.filter((c) => /^hidden test \d+$/.test(c.name));
  const factoryChecks = facts.checks.filter(
    (c) => !/^hidden test \d+$/.test(c.name) && !visibleNames.includes(c.name),
  );
  const exampleChecks = facts.checks.filter((c) => visibleNames.includes(c.name));
  let n = 1;
  if (visibleNames.length) {
    const failWord =
      facts.ticket.type === 'test-backfill'
        ? 'All of them had to pass there'
        : 'At least one had to fail there';
    lines.push(
      `${n++}. **Before the change:** the factory ran the example tests on the old code. ${failWord}, or the run would have stopped.`,
    );
    lines.push(
      `${n++}. **After the change:** the results below are for exactly the files in this pull request.`,
    );
  }
  if (hiddenChecks.length) {
    const passed = hiddenChecks.filter((c) => c.passed).length;
    lines.push(
      `${n++}. **Tests the builder never saw:** ${passed} of ${hiddenChecks.length} passed. A different AI wrote them. They stay hidden, so they are only counted here.`,
    );
  }
  if (visibleNames.length && exampleChecks.length) {
    lines.push('', '| Example | After the change |', '|---|---|');
    for (const name of visibleNames) {
      const c = exampleChecks.find((x) => x.name === name);
      const res = c ? (c.passed ? 'passed' : 'failed') : 'unknown';
      lines.push(`| ${cell(name)} | ${res} |`);
    }
  }
  if (factoryChecks.length) {
    lines.push('', '| Factory check | Result |', '|---|---|');
    for (const c of factoryChecks)
      lines.push(`| ${cell(c.name)} | ${c.passed ? 'passed' : 'failed'} |`);
  }
  return lines.join('\n');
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
