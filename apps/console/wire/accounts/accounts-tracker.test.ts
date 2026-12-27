/** Tests for tracker panel updates, page drawing, and viewer permissions */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { PULSE, page } from './accounts-rig.ts';

const NEW_CARD: ConnectionsView['assignments'][number] = {
  ...{
    userId: 'u1',
    assigned: true,
    ticketId: 'V1-900',
    title: 'Greet people',
    outcome: 'started',
    runId: 'r1',
  },
  ...{ reason: null, at: '2026-01-01T00:00:00Z' },
};

test('an open tracker panel shows a card that was assigned after it was opened', async () => {
  const { app, panel, server, lookAgain } = await page('requester', { pulse: PULSE });
  app.S.panel = { kind: 'conn', id: 'tracker' };
  assert.doesNotMatch(panel('conn', 'tracker')?.body ?? '', /V1-900/);
  server.connections = { pulse: PULSE, assignments: [NEW_CARD] };
  await lookAgain();
  assert.match(panel('conn', 'tracker')?.body ?? '', /V1-900/);
});

test('the page is drawn again only when something changed', async () => {
  const { app, lookAgain } = await page('requester', { pulse: PULSE });
  app.S.panel = { kind: 'conn', id: 'tracker' };
  let drawings = 0;
  app.paint = () => {
    drawings += 1;
  };
  await lookAgain();
  assert.equal(drawings, 0);
});

test('nobody is asked when the panel is closed, a form is open or a button is working', async () => {
  const { app, asked, lookAgain, wire } = await page('requester', { pulse: PULSE });
  const before = asked.length;
  app.S.panel = null;
  await lookAgain();
  app.S.panel = { kind: 'conn', id: 'tracker' };
  wire.busy = true;
  await lookAgain();
  wire.busy = false;
  await app.DO.cform?.('');
  await lookAgain();
  assert.equal(asked.length, before);
});

test('no answer leaves the panel as it was and shows no message', async () => {
  const { app, panel, server, lookAgain } = await page('requester', { pulse: PULSE });
  app.S.panel = { kind: 'conn', id: 'tracker' };
  const before = panel('conn', 'tracker')?.body;
  server.down = true;
  await lookAgain();
  assert.equal(panel('conn', 'tracker')?.body, before);
});

test('a viewer is told who can connect accounts, and the server is not asked', async () => {
  const { app, asked } = await page('viewer');
  for (const id of ['tracker', 'code']) {
    const { body } = app.panels.conn?.({ kind: 'conn', id }) ?? { body: '' };
    assert.match(body, /Your role is viewer.*An admin can make you a requester/);
    assert.equal(app.conn(id)?.status, 'off');
  }
  assert.deepEqual(asked, []);
});
