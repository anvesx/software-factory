/** Proves a ticket that cannot be read does not take the run list down with it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunSummary } from '#contracts/api/console.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { summarize } from '../view/summary.ts';

for (const error of [new TicketNotFound('V1-1'), new Error('Pulse failed: no answer')]) {
  test(`a run is listed by its ticket id when reading it throws ${error.name}`, async () => {
    const store = new MemoryRunStore();
    const run = await store.create(sampleRun());
    const fail = async () => {
      throw error;
    };
    const tickets: TicketSource = { list: fail, get: fail, comment: fail, close: fail };
    const { summary } = await summarize(store, tickets, run);
    const shown: Partial<RunSummary> = summary;
    assert.equal(shown.title, run.ticketId);
    assert.equal(shown.type, 'unknown');
    assert.equal(shown.requester, 'unknown');
  });
}
