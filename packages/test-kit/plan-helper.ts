/** Shared helpers for plan-related tests. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';

/** Adds a plan with both sets of tests. Returns its hash. */
export async function addPlan(evidence: EvidenceLog, summary: string) {
  const tests = { worker: 'glm', files: [], names: ['adds'] };
  await evidence.add('plan', { summary, steps: ['Add'], paths: ['src'] });
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
  return (await planHash(evidence)) ?? '';
}
