/** Tests: a GitHub sign-in that stays valid must not freeze the Tracker panel or steal the page. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PULSE, page } from '../accounts/accounts-rig.ts';
import { GITHUB } from '../connect/shared/fixtures.ts';

const CONNECTED = { pulse: PULSE, repos: [GITHUB], canAddRepos: true };
const OTHER_PROJECT = { ...PULSE, projectName: 'Second project' };

test('an open tracker panel stays true while more repos can be added', async () => {
  const { app, panel, server, lookAgain } = await page('requester', CONNECTED);
  app.S.panel = { kind: 'conn', id: 'tracker' };
  server.connections = { ...CONNECTED, pulse: OTHER_PROJECT };
  await lookAgain();
  assert.match(panel('conn', 'tracker')?.body ?? '', /Second project/);
});

test('an open code host panel is left alone while it has boxes to fill in', async () => {
  const { app, asked, lookAgain } = await page('requester', CONNECTED);
  app.S.panel = { kind: 'conn', id: 'code' };
  const before = asked.length;
  await lookAgain();
  assert.equal(asked.length, before);
});

test('the code host panel opens by itself only until the first repo is connected', async () => {
  const waiting = await page('requester', { canAddRepos: true });
  assert.deepEqual(waiting.app.S.panel, { kind: 'conn', id: 'code' });
  const connected = await page('requester', CONNECTED);
  assert.ok(!connected.app.S.panel);
});
