/** Tickets with a Start button come first, then the rest, each group in the order it came in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import type { AppState } from '../view.ts';
import { ticketsView } from './tickets-view.ts';

const ticket = (id: string, more: Partial<Ticket> = {}): Ticket => ({
  ...{ id, title: `Title ${id}`, body: '', type: 'small-feature', requester: 'a@x.example' },
  ...{ status: 'ready', blockedBy: [], allowedPaths: [] },
  ...more,
});

const stateOf = (tickets: Ticket[]): AppState => ({
  ...{ screen: 'tickets', signInAs: [], me: null, selected: null, problem: null },
  ...{ allowed: ['view', 'start'], runs: [], tickets },
});

/** The ticket ids in the order their rows appear in the html. */
const order = (html: string): string[] =>
  [...html.matchAll(/<strong>Title ([^<]+)<\/strong>/g)].map((m) => m[1] ?? '');

test('a blocked ticket A and a ready ticket B come out as B, A', () => {
  const html = ticketsView(stateOf([ticket('A', { blockedBy: ['X'] }), ticket('B')]));
  assert.deepEqual(order(html), ['B', 'A']);
});

test('two ready tickets keep their order', () => {
  const html = ticketsView(stateOf([ticket('B'), ticket('A')]));
  assert.deepEqual(order(html), ['B', 'A']);
});

test('startable tickets come first and each group keeps its incoming order', () => {
  const tickets = [
    ticket('A', { status: 'closed' }),
    ticket('B'),
    ticket('C', { status: 'todo' }),
    ticket('D'),
    ticket('E', { blockedBy: ['C'] }),
  ];
  assert.deepEqual(order(ticketsView(stateOf(tickets))), ['B', 'D', 'A', 'C', 'E']);
});

test('the array in the state has the same order after the view ran', () => {
  const tickets = [
    ticket('A', { blockedBy: ['X'] }),
    ticket('B'),
    ticket('C', { status: 'closed' }),
  ];
  const state = stateOf(tickets);
  ticketsView(state);
  assert.equal(state.tickets, tickets);
  assert.deepEqual(
    state.tickets.map((t) => t.id),
    ['A', 'B', 'C'],
  );
});
