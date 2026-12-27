import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import { approvedMerge } from '#packages/proofs/proofs.ts';
import { world } from './setup.ts';

const patch = { base: 'b', commit: 'c', tree: 't', patchId: 'p1', worker: 'codex' };

async function merging(requester?: null) {
  const it = await world({ state: 'in-review', waitingFor: 'merge-approval' }, requester);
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

test('nobody who asked for the work or shaped it may approve the merge', async () => {
  const { call, evidence } = await merging();
  await evidence.add('answer', { author: 'Cara@example.com', text: 'yes' });
  await evidence.add('plan-note', { author: 'dev@example.com', text: 'no', planHash: 'old' });
  const at = '2026-01-01T09:00:00.000Z';
  await evidence.add('steer-note', { id: 'n1', author: 'eve@example.com', text: 'Smaller', at });
  for (const email of [
    'ASHA@example.com',
    'cara@example.com',
    'DEV@example.com',
    'EVE@example.com',
  ]) {
    await assert.rejects(call('approve-merge', email, { value: 'p1' }), NotAllowed);
  }
  assert.equal(await evidence.latest('merge-approval'), null);
});

test('a remark on a plan that was replaced counts as shaping the work', async () => {
  const { call, evidence } = await merging();
  const about = { section: 'Steps', quote: '', text: 'Use cents', planHash: 'old' };
  await evidence.add('plan-comment', { id: 'c1', author: 'cara@example.com', ...about });
  await evidence.add('plan-chat', { author: 'Dev@example.com', text: 'Why?', planHash: 'old' });
  await evidence.add('plan-chat', { author: null, text: 'Because.', planHash: 'old' });
  await evidence.add('plan-note', { author: 'eve@example.com', text: 'Cents', planHash: 'old' });
  for (const email of ['CARA@example.com', 'dev@example.com']) {
    await assert.rejects(call('approve-merge', email, { value: 'p1' }), NotAllowed);
  }
});

test('a remark on the plan that was kept changed nothing, so its author may approve', async () => {
  const { call, evidence } = await merging();
  const about = { section: 'Steps', quote: '', text: 'Clear', planHash: 'kept' };
  await evidence.add('plan-comment', { id: 'c1', author: 'ben@example.com', ...about });
  await call('approve-merge', 'ben@example.com', { value: 'p1' });
  assert.ok(await evidence.latest('merge-approval'));
});

test('nobody approves the merge of a run whose requester is not recorded', async () => {
  const { call } = await merging(null);
  await assert.rejects(call('approve-merge', 'ben@example.com', { value: 'p1' }), NotAllowed);
});
