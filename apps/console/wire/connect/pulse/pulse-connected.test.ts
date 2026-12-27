/** What the panel shows once Pulse is connected. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Assignment } from '#contracts/ports/work/assignments.ts';
import { connectPanel } from '../panel.ts';
import { connections, PULSE, URL_ONE } from '../shared/fixtures.ts';
import type { ConnectState } from '../shared/state.ts';
import { notConnectedYet } from '../shared/state.ts';

const draw = (changes: Partial<ConnectState>) => {
  const { body, foot } = connectPanel('pulse', { ...notConnectedYet(), ...changes });
  return body + foot;
};
const EVIL = '<img src=x onerror="go()">';

test('connected: the project, the person, test and disconnect', () => {
  const html = draw({ view: connections({ pulse: PULSE }) });
  for (const text of ['Factory', 'Ana Rao', URL_ONE]) assert.ok(html.includes(text), text);
  assert.match(html, /data-do="ctest:pulse"/);
  assert.match(html, /data-do="cdis:pulse"/);
  assert.match(html, /data-do="cform"/);
});

test('the disconnect question belongs to one service', () => {
  const view = connections({ pulse: PULSE });
  assert.match(
    draw({ view, asking: 'pulse' }),
    /Disconnect Pulse\?[\s\S]*cdisyes:pulse[\s\S]*cdisno/,
  );
  assert.doesNotMatch(draw({ view, asking: 'github' }), /cdisyes/);
});

test('the last test is shown with its reason', () => {
  const tested = { pulse: { ok: false, note: `No ${EVIL}` }, github: null };
  const html = draw({ view: connections({ pulse: PULSE }), tested });
  assert.match(html, /No &lt;img/);
});

test('each assigned card says what became of it', () => {
  const card = (changes: Partial<Assignment>): Assignment => ({
    ...{ userId: 'u', ticketId: 'V1-1', title: EVIL, assigned: true, outcome: 'started' },
    ...{ runId: 'r1', reason: null, at: '2026-12-26T12:00:00.000Z', ...changes },
  });
  const assignments = [
    card({}),
    card({ ticketId: 'V1-2', outcome: 'refused', reason: 'It has no facts.' }),
    card({ ticketId: 'V1-3', outcome: 'seen' }),
    card({ ticketId: 'V1-4', outcome: 'pending' }),
  ];
  const html = draw({ view: connections({ pulse: PULSE, assignments }) });
  for (const text of ['V1-1', 'V1-2', 'V1-3', 'V1-4', 'Run started', 'It has no facts.'])
    assert.ok(html.includes(text), text);
  assert.match(html, /assigned before/);
  assert.doesNotMatch(html, /<img/);
});
