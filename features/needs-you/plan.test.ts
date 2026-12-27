import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import { approvedPlan } from '#packages/proofs/proofs.ts';
import { sendBack } from './decisions.ts';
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

test('the person who asked, answered or sent an older plan back may approve the plan', async () => {
  for (const email of ['asha@example.com', 'cara@example.com', 'dev@example.com']) {
    const { call, evidence, signer, hash } = await world(waiting);
    await evidence.add('answer', { author: 'cara@example.com', text: 'yes' });
    await evidence.add('plan-note', { author: 'dev@example.com', text: 'no', planHash: 'old' });
    await call('approve-plan', email, { value: hash });
    assert.equal((await approvedPlan({ runId: 'run-1', evidence, signer }))?.approver, email);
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

test('an empty or too long note is refused', async () => {
  const { call, evidence, hash } = await world(waiting);
  for (const text of ['', '  \n', undefined, 7, 'x'.repeat(4001)]) {
    await assert.rejects(call('send-back', 'ben@example.com', { value: hash, text }), BadRequest);
  }
  assert.equal(await evidence.latest('plan-note'), null);
});

test('the plan page may join more remarks than one person can type', async () => {
  const { store, signer, evidence, now, hash } = await world(waiting);
  const text = 'x'.repeat(9000);
  const by = { evidence, email: 'ben@example.com', value: hash, text };
  await sendBack({ store, signer }, { run: await now(), ...by });
  assert.equal((await evidence.latest('plan-note'))?.text, text);
});
