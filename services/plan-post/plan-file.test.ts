/** The plan file is never written from half a plan. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import { planFile } from './plan-file.ts';
import { rig } from './rig.ts';

for (const missing of ['plan', 'visible-tests', 'hidden-tests']) {
  test(`refuses while there is no ${missing}`, async () => {
    const { store, run, planned } = await rig();
    await planned('first plan');
    const whole = store.evidence(run);
    const latest = ((kind) =>
      kind === missing ? Promise.resolve(null) : whole.latest(kind)) as EvidenceLog['latest'];
    const half: EvidenceLog = { latest, add: whole.add, all: whole.all };
    await assert.rejects(planFile('V1-900', 'Wave', half), /the plan is not complete/);
  });
}
