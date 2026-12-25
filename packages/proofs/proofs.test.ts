import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Patch } from '#contracts/handoff/evidence.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { FakeSigner, MemoryEvidence } from '#packages/test-kit/fakes.ts';
import { approvedMerge, approvedPlan, verifiedPatch } from './proofs.ts';

const signer = new FakeSigner();
const patch: Patch = { base: 'b1', commit: 'c1', tree: 't1', patchId: 'p1', worker: 'codex' };
const tests = { worker: 'glm', files: [], names: ['adds'] };
const plan = { summary: 'Add', steps: ['Add'], paths: ['src'] };

async function planned() {
  const evidence = new MemoryEvidence();
  await evidence.add('plan', plan);
  await evidence.add('visible-tests', tests);
  await evidence.add('hidden-tests', tests);
  const approval = { runId: 'r1', approver: 'ana', planHash: (await planHash(evidence)) ?? '' };
  await evidence.add('plan-approval', await signer.sign(approval));
  return { runId: 'r1', evidence, signer };
}

test('a plan approval holds until a test changes', async () => {
  const of = await planned();
  assert.equal((await approvedPlan(of))?.approver, 'ana');
  await of.evidence.add('hidden-tests', { ...tests, names: ['adds twice'] });
  assert.equal(await approvedPlan(of), null);
});

test('an approval from another run or with a changed payload does not count', async () => {
  const of = await planned();
  assert.equal(await approvedPlan({ ...of, runId: 'r2' }), null);
  const record = await of.evidence.latest('plan-approval');
  assert.ok(record);
  const forged = { ...record, payload: { ...record.payload, approver: 'mallory' } };
  await of.evidence.add('plan-approval', forged);
  assert.equal(await approvedPlan(of), null);
});

test('a patch counts as verified only on the same files, the same base and a pass', async () => {
  const good = { runId: 'r1', base: 'b1', tree: 't1', passed: true };
  const cases = [
    good,
    { ...good, tree: 't2' },
    { ...good, base: 'b2' },
    { ...good, passed: false },
  ];
  const answers = cases.map(async (result) => {
    const evidence = new MemoryEvidence();
    await evidence.add('patch', patch);
    await evidence.add('verify-result', await signer.sign(result));
    return (await verifiedPatch({ runId: 'r1', evidence, signer })) !== null;
  });
  assert.deepEqual(await Promise.all(answers), [true, false, false, false]);
});

test('a merge approval survives a move onto a newer main but not an edit', async () => {
  const evidence = new MemoryEvidence();
  await evidence.add('patch', { ...patch, base: 'b2', commit: 'c2', tree: 't2' });
  const approval = { runId: 'r1', approver: 'ana', patchId: 'p1' };
  await evidence.add('merge-approval', await signer.sign(approval));
  assert.equal((await approvedMerge({ runId: 'r1', evidence, signer }))?.approver, 'ana');
  await evidence.add('patch', { ...patch, patchId: 'p2' });
  assert.equal(await approvedMerge({ runId: 'r1', evidence, signer }), null);
});
