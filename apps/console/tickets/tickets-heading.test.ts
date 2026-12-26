/** The heading shows the count of tickets. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import { ticketsView } from './tickets-view.ts';

const ticket = (id: string): Ticket => ({
  id,
  title: `Title ${id}`,
  body: '',
  type: 'small-feature',
  requester: 'a@x.example',
  status: 'ready',
  blockedBy: [],
  allowedPaths: [],
});

const show = (tickets: Ticket[]): string =>
  ticketsView({
    screen: 'tickets',
    signInAs: [],
    me: null,
    selected: null,
    problem: null,
    allowed: ['view', 'start'],
    runs: [],
    tickets,
  });

test('heading shows Tickets · N with the number of tickets', () => {
  const html = show([ticket('T-1'), ticket('T-2')]);
  assert.match(html, /<div class="lab">Tickets · 2<\/div>/);
});

test('heading shows Tickets · 0 when there are no tickets', () => {
  const html = show([]);
  assert.match(html, /<div class="lab">Tickets · 0<\/div>/);
  assert.match(html, />No tickets</);
});
