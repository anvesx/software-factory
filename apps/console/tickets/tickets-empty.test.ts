/** With no tickets, the list says what to do next. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import { ticketsView } from './tickets-view.ts';

const SENTENCE = 'No tickets yet. Add a markdown file to the tickets folder and it shows up here.';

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

test('no tickets say what to do next', () => {
  const html = show([]);
  assert.ok(html.includes(`<p>${SENTENCE}</p>`), html);
});

test('one ticket does not show the empty sentence', () => {
  const html = show([ticket('T-1')]);
  assert.ok(!html.includes(SENTENCE), html);
  assert.ok(!html.includes('No tickets'), html);
  assert.match(html, />Title T-1</);
});
