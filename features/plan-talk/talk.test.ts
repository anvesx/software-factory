/** What the plan page is told about a plan, its comments and its chat. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { world } from './setup.ts';

test('shows the whole plan and that it waits', async () => {
  const { planned, look, run } = await world();
  const hash = await planned('First plan');
  const page = await look();
  assert.match(page.text, /First plan/);
  assert.equal(page.runId, run.id);
  assert.equal(page.ticketId, run.ticketId);
  assert.equal(page.title, 'Round the total');
  assert.equal(page.planHash, hash);
  assert.equal(page.open, true);
  assert.deepEqual([page.comments, page.chat, page.answering], [[], [], false]);
  assert.deepEqual(page.may, { talk: true, revise: true, approve: true });
});

test('keeps remarks on an older plan and says they are old', async () => {
  const { planned, look, call } = await world();
  const planHash = await planned('First plan');
  await call('plan/comments', { planHash, section: 'Goal', quote: '', text: 'Too wide' });
  await call('plan/ask', { planHash, text: 'Why?' });
  assert.equal((await look()).comments[0]?.current, true);
  await planned('Second plan');
  const page = await look();
  assert.deepEqual([page.comments[0]?.current, page.chat[0]?.current], [false, false]);
  assert.equal(page.answering, false);
});

test('a plan that no longer waits can be read and nothing else', async () => {
  const { planned, look } = await world({ state: 'building', waitingFor: null });
  await planned('First plan');
  const page = await look();
  assert.equal(page.open, false);
  assert.deepEqual(page.may, { talk: false, revise: false, approve: false });
});

test('offers only what this person may do', async () => {
  const { planned, look } = await world();
  await planned('First plan');
  const asker = await look({ email: 'asker@example.com' });
  assert.deepEqual(asker.may, { talk: true, revise: true, approve: false });
  const requester = await look({ role: 'requester' });
  assert.deepEqual(requester.may, { talk: true, revise: false, approve: false });
});

test('says there is no plan yet, and hides the runs of others', async () => {
  const early = await world();
  await assert.rejects(early.look(), { name: 'NotFound', message: 'This run has no plan yet.' });
  const other = await world({ customerId: 'someone-else' });
  await other.planned('First plan');
  await assert.rejects(other.look(), { name: 'NotFound', message: 'There is no such run.' });
});

test('each route asks for the right power', async () => {
  const { routes } = await world();
  const needs = Object.fromEntries(routes.map((r) => [`${r.method} ${r.path}`, r.needs]));
  assert.deepEqual(needs, {
    'GET /api/runs/:id/plan': 'view',
    'POST /api/runs/:id/plan/comments': 'answer',
    'POST /api/runs/:id/plan/ask': 'answer',
    'POST /api/runs/:id/plan/revise': 'send-back',
  });
});
