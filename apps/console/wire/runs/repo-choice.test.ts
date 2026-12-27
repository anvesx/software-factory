/** Back from GitHub, a person is shown the repos to choose from, but never loses a panel they opened. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { fakeWire, settled } from '../fake-wire.ts';
import { installConnections } from '../panels/connect-panels.ts';
import type { AccountsApp } from '../panels/design-panels.ts';

const MUST_CHOOSE: ConnectionsView = {
  ...{ pulse: null, github: null, gitHubApp: 'ready', pickRepo: true },
  ...{ pulseUrls: ['https://pulse.test'], assignments: [] },
};

/** The page just loaded, and the server has not answered yet. */
function waitingPage() {
  const { wire } = fakeWire();
  let answer: () => void = () => undefined;
  const answered = new Promise<void>((done) => {
    answer = done;
  });
  wire.api.get = (async (path: string) => {
    await answered;
    return path === '/api/connections' ? MUST_CHOOSE : { repos: [], installUrl: '' };
  }) as typeof wire.api.get;
  const app = wire.app as AccountsApp;
  app.S.panel = null;
  Object.assign(app, { conn: () => undefined, panels: {} });
  installConnections(wire, app);
  const serverAnswers = async () => {
    answer();
    await settled();
    await settled();
  };
  return { app, serverAnswers };
}

test('the Code host panel opens by itself while a repo must still be chosen', async () => {
  const { app, serverAnswers } = waitingPage();
  await serverAnswers();
  assert.deepEqual(app.S.panel, { kind: 'conn', id: 'code' });
});

test('a panel opened before the server answered stays open', async () => {
  const { app, serverAnswers } = waitingPage();
  app.S.panel = { kind: 'conn', id: 'tracker' };
  await serverAnswers();
  assert.deepEqual(app.S.panel, { kind: 'conn', id: 'tracker' });
});
