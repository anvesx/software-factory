import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Run } from '#contracts/handoff/run.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun, sampleTicket } from '#packages/test-kit/samples.ts';
import { STARTED, summarize } from './summary.ts';

const tickets: TicketSource = {
  list: async () => [sampleTicket()],
  get: async () => sampleTicket(),
  comment: () => Promise.resolve(),
  close: () => Promise.resolve(),
};

const same = ({ state, resumeState, waitingFor, attempt }: Run) => ({
  state,
  resumeState,
  waitingFor,
  attempt,
});

test('the actor of the Run started event is the requester, not the ticket requester', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun());
  const saved = await store.save(run, same(run), 'ravi@example.com', STARTED);
  const { summary } = await summarize(store, tickets, saved);
  assert.equal(summary.requester, 'ravi@example.com');
});

test('a run with no Run started event has the ticket requester', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun());
  const { summary } = await summarize(store, tickets, run);
  assert.equal(summary.requester, 'asha@example.com');
});

test('a later event by another person with another note keeps the first requester', async () => {
  const store = new MemoryRunStore();
  const run = await store.create(sampleRun());
  const started = await store.save(run, same(run), 'ravi@example.com', STARTED);
  const later = await store.save(started, same(started), 'mei@example.com', 'Looked again');
  const { summary } = await summarize(store, tickets, later);
  assert.equal(summary.requester, 'ravi@example.com');
});

test('a run waiting for plan-approval has the status waiting', async () => {
  const store = new MemoryRunStore();
  const run = sampleRun({ state: 'planned', waitingFor: 'plan-approval' });
  const { summary } = await summarize(store, tickets, run);
  assert.equal(summary.status, 'waiting');
});

test('a cancelled run has the status stopped', async () => {
  const store = new MemoryRunStore();
  const { summary } = await summarize(store, tickets, sampleRun({ state: 'cancelled' }));
  assert.equal(summary.status, 'stopped');
});

test('a closed run has the status done', async () => {
  const store = new MemoryRunStore();
  const { summary } = await summarize(store, tickets, sampleRun({ state: 'closed' }));
  assert.equal(summary.status, 'done');
});
