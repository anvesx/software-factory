/** Which tickets can be started, and why the others cannot. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunSummary } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import type { AppState } from '../view.ts';
import { ticketsView } from './tickets-view.ts';

const ticket = (id: string, more: Partial<Ticket> = {}): Ticket => ({
  ...{ id, title: `Title ${id}`, body: '', type: 'small-feature', requester: 'a@x.example' },
  ...{ status: 'ready', blockedBy: [], allowedPaths: [] },
  ...more,
});

const run = (status: RunSummary['status']): RunSummary => ({
  ...{ id: 'r1', ticketId: 'T-1', title: 't', type: 'small-feature', repo: 'r', requester: 'a' },
  ...{ state: 'planned', stage: 'plan', status, waitingFor: null },
  ...{ attempt: 1, version: 1, updatedAt: '' },
});

const show = (tickets: Ticket[], more: Partial<AppState> = {}) =>
  ticketsView({
    ...{ screen: 'tickets', signInAs: [], me: null, selected: null, problem: null },
    ...{ allowed: ['view', 'start'], runs: [], tickets },
    ...more,
  });

test('a ready ticket shows its details and a start button carrying its id', () => {
  const html = show([ticket('T-1')]);
  assert.match(html, />Title T-1<[\s\S]*T-1 · small-feature · ready · blockers: none/);
  assert.match(html, /<button type="button"[^>]*data-do="start"[^>]*data-value="T-1"/);
});

test('a blocked ticket shows its open blocker and no start button', () => {
  const blocked = ticket('T-2', { blockedBy: ['T-0', 'T-9'] });
  const html = show([blocked, ticket('T-0', { status: 'closed' })]);
  assert.match(html, /Blocked by T-9/);
  assert.doesNotMatch(html, /data-value="T-2"/);
});

test('a ticket with a run that is not over shows no start button', () => {
  for (const status of ['working', 'waiting', 'paused'] as const) {
    const html = show([ticket('T-1')], { runs: [run(status)] });
    assert.doesNotMatch(html, /<button/, status);
    assert.match(html, /A run is already going/, status);
  }
});

test('a ticket whose only run is over can be started again', () => {
  for (const status of ['done', 'failed', 'stopped'] as const) {
    assert.match(show([ticket('T-1')], { runs: [run(status)] }), /data-do="start"/, status);
  }
});

test('a ticket that is not ready, or a person who may not start, gets a reason', () => {
  assert.match(show([ticket('T-1', { status: 'todo' })]), /Not ready yet/);
  assert.match(show([ticket('T-1', { status: 'closed' })]), /Already closed/);
  const viewer = show([ticket('T-1')], { allowed: ['view'] });
  assert.match(viewer, /You may not start tickets/);
  assert.doesNotMatch(viewer, /<button/);
});

test('ticket text shows as text', () => {
  assert.doesNotMatch(show([ticket('T-1', { title: '<img src=x>' })]), /<img/);
});
