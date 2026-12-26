import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import { approvedMerge } from '#packages/proofs/proofs.ts';
import { world } from './setup.ts';

const patch = { base: 'b', commit: 'c', tree: 't', patchId: 'p1', worker: 'codex' };

async function merging() {
  const it = await world({ state: 'in-review', waitingFor: 'merge-approval' });
  await it.evidence.add('patch', patch);
  return it;
}

test('a merge approval of the newest patch is signed and ends the wait', async () => {
  const { call, now, evidence, signer } = await merging();
  await call('approve-merge', 'ben@example.com', { value: 'p1' });
  const approval = await approvedMerge({ runId: 'run-1', evidence, signer });
  assert.equal(approval?.approver, 'ben@example.com');
  assert.equal((await now()).waitingFor, null);
});

test('a merge approval for an older patch or by the requester is refused', async () => {
  const { call, evidence } = await merging();
  await assert.rejects(call('approve-merge', 'asha@example.com', { value: 'p1' }), NotAllowed);
  await evidence.add('patch', { ...patch, patchId: 'p2' });
  await assert.rejects(call('approve-merge', 'ben@example.com', { value: 'p1' }), BadRequest);
  assert.equal(await evidence.latest('merge-approval'), null);
});

const asking = { state: 'needs-input', resumeState: 'checked', waitingFor: 'answer' } as const;

test('an answer moves the run back to the state it came from', async () => {
  const { call, now, evidence } = await world(asking);
  await call('answer', 'asha@example.com', { text: 'Use cents' });
  assert.deepEqual(await evidence.latest('answer'), {
    author: 'asha@example.com',
    text: 'Use cents',
  });
  assert.equal((await now()).state, 'checked');
  assert.equal((await now()).waitingFor, null);
});

test('an empty or too long answer is refused', async () => {
  const { call, evidence } = await world(asking);
  for (const text of ['', ' ', 'x'.repeat(4001)]) {
    await assert.rejects(call('answer', 'ben@example.com', { text }), BadRequest);
  }
  assert.equal(await evidence.latest('answer'), null);
  await call('answer', 'ben@example.com', { text: 'x'.repeat(4000) });
});

test('an answer to a run that asked nothing is refused', async () => {
  const { call } = await world({ state: 'building' });
  await assert.rejects(call('answer', 'ben@example.com', { text: 'hi' }), BadRequest);
});
