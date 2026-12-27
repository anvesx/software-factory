/** Turns recorded checks into the two result tables in the pull request. */
import type { CheckResult } from '#contracts/handoff/evidence.ts';
import type { Facts } from '../facts.ts';
import { cell } from '../safe.ts';

export type CheckGroups = {
  visibleNames: string[];
  hiddenChecks: CheckResult[];
  factoryChecks: CheckResult[];
  exampleChecks: CheckResult[];
};

export function checkGroups(facts: Facts): CheckGroups {
  const visibleNames = facts.visible?.names ?? [];
  const hiddenChecks = facts.checks.filter((check) => /^hidden test \d+$/.test(check.name));
  const factoryChecks = facts.checks.filter(
    (check) => !/^hidden test \d+$/.test(check.name) && !visibleNames.includes(check.name),
  );
  const exampleChecks = facts.checks.filter((check) => visibleNames.includes(check.name));
  return { visibleNames, hiddenChecks, factoryChecks, exampleChecks };
}

export function resultTables(groups: CheckGroups): string[] {
  return [...exampleTable(groups), ...factoryTable(groups.factoryChecks)];
}

function exampleTable({ visibleNames, exampleChecks }: CheckGroups): string[] {
  if (visibleNames.length === 0 || exampleChecks.length === 0) return [];
  const lines = ['', '| Example | After the change |', '|---|---|'];
  for (const name of visibleNames) {
    const check = exampleChecks.find((candidate) => candidate.name === name);
    lines.push(`| ${cell(name)} | ${resultOf(check)} |`);
  }
  return lines;
}

function resultOf(check: CheckResult | undefined): string {
  if (!check) return 'unknown';
  return check.passed ? 'passed' : 'failed';
}

function factoryTable(checks: CheckResult[]): string[] {
  if (checks.length === 0) return [];
  const lines = ['', '| Factory check | Result |', '|---|---|'];
  for (const check of checks)
    lines.push(`| ${cell(check.name)} | ${check.passed ? 'passed' : 'failed'} |`);
  return lines;
}
