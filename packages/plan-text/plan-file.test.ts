/** The plan file is never written from half a plan. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { planFile } from './plan-file.ts';

for (const missing of ['plan', 'visible-tests', 'hidden-tests']) {
  test(`refuses while there is no ${missing}`, async () => {
    const store = new MemoryRunStore();
    const whole = store.evidence(await store.create(sampleRun()));
    const tests = { worker: 'glm', files: [], names: ['adds'] };
    await whole.add('plan', { summary: 'first plan', steps: ['Add'], paths: ['src'] });
    await whole.add('visible-tests', tests);
    await whole.add('hidden-tests', tests);
    await planFile('V1-900', 'Wave', whole);
    const latest = ((kind) =>
      kind === missing ? Promise.resolve(null) : whole.latest(kind)) as EvidenceLog['latest'];
    const half: EvidenceLog = { latest, add: whole.add, addOnce: whole.addOnce, all: whole.all };
    await assert.rejects(planFile('V1-900', 'Wave', half), /the plan is not complete/);
  });
}
