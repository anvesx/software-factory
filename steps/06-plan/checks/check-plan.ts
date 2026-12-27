/** Refuses a plan the factory must not show a person: wrong size, loose path or out of bounds. */
import type { Plan } from '#contracts/handoff/evidence.ts';
import type { PlanStudy } from '#contracts/handoff/plan-study.ts';
import type { WorkType } from '#contracts/ports/work/ticket-source.ts';
import { asObject, textField, textList } from '#packages/agent-kit/read-fields.ts';
import { isInsideAny } from '#packages/change-rules/inside.ts';
import { brokenRules, isTestFile } from '#packages/change-rules/rules.ts';

type Bounds = { type: WorkType; allowedPaths: string[]; protectedPaths: string[] };

export function checkPlan(value: unknown, bounds: Bounds): Plan {
  const answer = asObject(value);
  const summary = textField(answer, 'summary');
  if (summary.length > 600) throw new Error('"summary" must be at most 600 characters');
  const steps = shortList(answer, 'steps');
  const paths = shortList(answer, 'paths');
  for (const file of paths) checkPath(file, bounds);
  const study = answer.study;
  if (study === undefined || study === null) return { summary, steps, paths };
  return { summary, steps, paths, study: study as PlanStudy };
}

function shortList(from: Record<string, unknown>, name: string): string[] {
  const list = textList(from, name);
  if (list.length < 1 || list.length > 12) throw new Error(`"${name}" must hold 1 to 12 entries`);
  return list;
}

function checkPath(file: string, { type, allowedPaths, protectedPaths }: Bounds): void {
  if (file === '' || file.endsWith('/') || hasParentStep(file) || /[*\s]/.test(file)) {
    throw new Error(`"${file}" is not a plain path: no trailing /, "..", "*" or spaces`);
  }
  if (!isInsideAny(file, allowedPaths)) throw new Error(`${file} is outside the ticket's folders`);
  // Asked as a new, normal file, so only the protected rules can speak.
  const added = { path: file, status: 'A', mode: '100644' };
  const [broken] = brokenRules([added], { allowedPaths, protectedPaths, approvedTests: [] });
  if (broken) throw new Error(broken);
  // The build may not edit an existing test, so a plan that asks it to is a lost try.
  if (type !== 'test-backfill' && isTestFile(file)) {
    throw new Error(`${file} is a test file: another step writes the tests, so leave it out`);
  }
}

/** `a..b.ts` is a fine name. Only a whole part of `..` climbs out of the folder. */
function hasParentStep(file: string): boolean {
  return file.split('/').includes('..');
}
