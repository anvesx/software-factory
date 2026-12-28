import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { fakeWire } from '../fake-wire.ts';
import { unguard } from '../sign-in/guard.ts';
import { signInPicker } from '../sign-in/sign-in.ts';
import { installLive, startable, ticketRows } from './live-screen.ts';

const ticket = (id: string, over: Partial<Ticket>): Ticket => ({
  ...{ id, title: `Do <${id}>`, body: '', type: 'bug-fix', requester: 'a@b.c' },
  ...{ status: 'ready', blockedBy: [], allowedPaths: [], ...over },
  target: { repository: null, branch: null },
});

test('only a ready ticket whose blockers are closed can be started', () => {
  const { wire } = fakeWire();
  wire.tickets = [
    ticket('A', { status: 'closed' }),
    ticket('B', { blockedBy: ['A'] }),
    ticket('C', { blockedBy: ['B'] }),
    ticket('D', { status: 'todo' }),
    ticket('E', { blockedBy: ['missing'] }),
  ];
  assert.deepEqual(
    startable(wire).map((one) => one.id),
    ['B'],
  );
  assert.match(unguard(ticketRows(wire)), /data-do="start:B".*Do &lt;B>/);
});

test('a ticket is not offered again while a run is working on it', () => {
  const { wire, run } = fakeWire();
  wire.tickets = [ticket(run.ticketId, {})];
  assert.deepEqual(startable(wire), []);
  const [only] = wire.app.DB.runs;
  if (only) only.summary = { ...only.summary, status: 'stopped' };
  assert.equal(startable(wire).length, 1);
});

test('a local factory offers its test people instead of Google', () => {
  const html = '<div class="sg-act x"><button class="sg-go"></button></div>';
  const page = signInPicker(html, { signInAs: ['owner@factory.local'], waiting: null });
  assert.match(page, /data-do="signin:owner@factory\.local"/);
  assert.equal(signInPicker(html, { signInAs: [], waiting: null }), html);
});

test('the bar speaks to the builder, answers a question, and rests when the run is over', () => {
  const { wire, run } = fakeWire();
  const cmd = () => ({
    cl: 'Speaking to',
    ph: 'Tell it',
    small: 'to',
    big: '3 scouts',
    quick: ['x'],
  });
  Object.assign(wire.app.routes, { live: { left: () => '', cmd } });
  installLive(wire);
  const bar = () => wire.app.routes.live?.cmd?.();
  assert.deepEqual(
    [bar()?.big, bar()?.quick],
    [
      'Builder',
      ['Keep the change smaller', 'Explain what you are doing', 'Add a test for the empty case'],
    ],
  );
  run.waitingFor = 'answer';
  assert.deepEqual([bar()?.big, bar()?.ph], ['Factory', 'Type your answer']);
  Object.assign(run, { waitingFor: null, status: 'failed' });
  assert.deepEqual([bar()?.big, bar()?.cl], ['Nobody', 'This run is over']);
});
