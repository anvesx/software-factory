/** Writes the ordered actions a person can use to review the change. */
import { quoteInline } from '#packages/plan-text/parts/code-marks.ts';
import type { Facts } from '../facts.ts';
import { clause, safe } from '../safe.ts';

export function reviewLines(facts: Facts): string[] {
  const lines = ['', '## How to review this', ''];
  const tests = new Set(facts.visible?.files.map((file) => file.path) ?? []);
  const code = facts.changes.filter((change) => change.status !== 'D' && !tests.has(change.path));
  let number = 1;
  if (code.length > 0) {
    lines.push(
      `${number++}. Read the code: ${code.map((change) => quoteInline(change.path)).join(', ')}.`,
    );
  }
  if (facts.visible?.files.length) {
    const examples = facts.visible.files.map((file) => quoteInline(file.path)).join(', ');
    lines.push(`${number++}. Read the examples it had to meet: ${examples}.`);
  }
  number = addRisks(lines, facts, number);
  number = addEdgeCases(lines, facts, number);
  addTestCommand(lines, facts, number);
  return lines;
}

function addRisks(lines: string[], facts: Facts, number: number): number {
  const risks = facts.plan?.study?.risks ?? [];
  if (risks.length === 0) return number;
  lines.push(`${number}. Look hardest at these risks. Each has the planner's answer:`);
  for (const risk of risks)
    lines.push(`   - ${clause(risk.risk)}. **Answer:** ${safe(risk.answer)}`);
  return number + 1;
}

function addEdgeCases(lines: string[], facts: Facts, number: number): number {
  const edgeCases = facts.plan?.study?.edgeCases ?? [];
  if (edgeCases.length === 0) return number;
  lines.push(`${number}. Ask whether the tests cover these edge cases from the plan:`);
  for (const edgeCase of edgeCases) lines.push(`   - ${safe(edgeCase)}`);
  return number + 1;
}

function addTestCommand(lines: string[], facts: Facts, number: number) {
  const tests = testPaths(facts);
  if (tests.length === 0) return;
  lines.push(`${number}. Run the tests on your own machine:`, '', '```bash');
  lines.push(`git fetch origin factory/${facts.ticket.id} && git switch --detach FETCH_HEAD`);
  lines.push(`${facts.testFiles.join(' ')} ${tests.join(' ')}`, '```');
}

function testPaths(facts: Facts): string[] {
  const files = facts.visible?.files ?? [];
  if (files.length === 0) return [];
  const paths = files.map((file) => file.path);
  return paths.every((path) => /^[\w./@-]+$/.test(path)) ? paths : [];
}
