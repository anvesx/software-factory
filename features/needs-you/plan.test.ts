import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import { approvedPlan } from '#packages/proofs/proofs.ts';
import { world } from './setup.ts';

const waiting = { state: 'specified', waitingFor: 'plan-approval' } as const;

test('an approver approves the plan shown and the proof accepts it', async () => {
  const { call, now, evidence, signer, hash } = await world(waiting);
  assert.deepEqual(await call('approve-plan', 'ben@example.com', { value: hash }), { ok: true });
  assert.equal(
    (await approvedPlan({ runId: 'run-1', evidence, signer }))?.approver,
    'ben@example.com',
  );
  assert.equal((await now()).waitingFor, null);
  assert.equal((await now()).state, 'specified');
});

test('an approval with an old plan hash is refused and adds no evidence', async () => {
  const { call, evidence, hash } = await world(waiting);
  await evidence.add('plan', { summary: 'Other', steps: [], paths: [] });
  await assert.rejects(call('approve-plan', 'ben@example.com', { value: hash }), BadRequest);
  assert.equal(await evidence.latest('plan-approval'), null);
});

test('the requester cannot approve, also with other letter case', async () => {
  const { call, evidence, hash } = await world(waiting);
  await assert.rejects(call('approve-plan', 'ASHA@example.com', { value: hash }), NotAllowed);
  assert.equal(await evidence.latest('plan-approval'), null);
});

test('nobody approves a run whose requester is not recorded', async () => {
  const { call, hash } = await world(waiting, null);
  await assert.rejects(call('approve-plan', 'ben@example.com', { value: hash }), NotAllowed);
});

test('a person who answered or sent the plan back cannot approve', async () => {
  const { call, evidence, hash } = await world(waiting);
  await evidence.add('answer', { author: 'Cara@example.com', text: 'yes' });
  await evidence.add('plan-note', { author: 'dev@example.com', text: 'no', planHash: 'old' });
  for (const email of ['cara@example.com', 'DEV@example.com']) {
    await assert.rejects(call('approve-plan', email, { value: hash }), NotAllowed);
  }
});

test('an approval while the run is not waiting is refused', async () => {
  const { call, hash } = await world({ state: 'specified' });
  await assert.rejects(call('approve-plan', 'ben@example.com', { value: hash }), BadRequest);
});

test('a missing run and another customer run are not found', async () => {
  const other = await world({ ...waiting, customerId: 'acme' });
  const mine = await world(waiting);
  const body = { value: mine.hash };
  await assert.rejects(other.call('approve-plan', 'ben@example.com', body), NotFound);
  await assert.rejects(mine.call('approve-plan', 'ben@example.com', body, 'nope'), NotFound);
});

test('sending a plan back keeps the note and ends the wait', async () => {
  const { call, now, evidence, hash } = await world(waiting);
  await call('send-back', 'ben@example.com', { value: hash, text: ' Too wide ' });
  const note = await evidence.latest('plan-note');
  assert.deepEqual(note, { author: 'ben@example.com', text: 'Too wide', planHash: hash });
  assert.equal((await now()).waitingFor, null);
});

test('an empty note is refused', async () => {
  const { call, evidence, hash } = await world(waiting);
  for (const text of ['', '  \n', undefined, 7]) {
    await assert.rejects(call('send-back', 'ben@example.com', { value: hash, text }), BadRequest);
  }
  assert.equal(await evidence.latest('plan-note'), null);
});
