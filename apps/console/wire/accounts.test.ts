/** The Tracker, Code host and role panels show real accounts; every other panel stays the design's. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Role } from '#contracts/api/console.ts';
import { installAccounts } from './accounts.ts';
import type { AccountsApp } from './design-panels.ts';
import { fakeWire, settled } from './fake-wire.ts';

const NOTHING: ConnectionsView = {
  ...{ pulse: null, github: null, gitHubApp: 'ready', pickRepo: false },
  ...{ pulseUrls: ['https://pulse.test'], assignments: [] },
};
const PULSE = {
  ...{ url: 'https://pulse.test', projectId: 'p1', projectName: 'Greetings' },
  ...{ personId: 'ana', personName: 'Ana' },
};
const ANA = {
  ...{ id: 'u1', email: 'ana@example.com', name: 'Ana', role: 'admin', active: true },
  ...{ createdAt: '2026-01-01T00:00:00Z', lastSignInAt: null },
};

/** A page after the design's last script ran, signed in as someone with this role. */
async function page(role: Role, connections: Partial<ConnectionsView> = {}) {
  const server = { connections, down: false };
  const { wire, sent } = fakeWire();
  const asked: string[] = [];
  const pressed: string[] = [];
  wire.me = { email: 'ana@example.com', role } as NonNullable<typeof wire.me>;
  wire.api.get = (async (path: string) => {
    asked.push(path);
    if (path === '/api/people') return { people: [ANA] };
    if (path === '/api/connections/github/repos')
      return { repos: [], installUrl: 'https://github.com/x' };
    if (server.down) throw new Error('no answer');
    return { ...NOTHING, ...server.connections };
  }) as typeof wire.api.get;
  const conns = ['tracker', 'code', 'chat'].map((id) => ({
    ...{
      id,
      product: id === 'tracker' ? 'Linear' : 'GitHub',
      status: 'warn',
      rate: 9,
      note: 'old',
    },
  }));
  const design =
    (name: string) =>
    ({ id }: { id?: string }) => ({
      ...{ icon: 'x', title: `the design's ${name} ${id}`, tag: '', body: '' },
    });
  const app = wire.app as AccountsApp;
  Object.assign(app, {
    conn: (id: string) => conns.find((one) => one.id === id),
    panels: { conn: design('system'), who: design('access'), run: design('run') },
    D: { roles: [{ id: 'admin' }, { id: 'viewer' }] },
  });
  for (const name of ['ctest', 'cdis', 'cdisyes', 'cdisno'])
    app.DO[name] = (id) => void pressed.push(`${name} ${id}`);
  const lookAgain = installAccounts(wire);
  await settled();
  await settled();
  const panel = (kind: string, id: string) => app.panels[kind]?.({ kind, id });
  return { wire, app, asked, sent, pressed, conns, panel, server, lookAgain };
}

test('the tracker is Pulse and the code host is GitHub; other systems keep their own panel', async () => {
  const { panel } = await page('requester');
  assert.equal(panel('conn', 'tracker')?.tag, 'Pulse');
  assert.equal(panel('conn', 'code')?.tag, 'GitHub');
  assert.equal(panel('conn', 'chat')?.title, "the design's system chat");
  assert.equal(panel('run', 'r1')?.title, "the design's run r1");
});

test('the sign-in panel says who is signed in, without made-up traffic', async () => {
  const { panel } = await page('requester');
  const shown = panel('conn', 'signin');
  assert.equal(shown?.title, 'Sign-in');
  assert.match(shown?.body ?? '', /ana@example\.com.*requester/s);
  assert.doesNotMatch(shown?.body ?? '', /events|%/);
});

test('the two tiles say what is really connected', async () => {
  const { conns } = await page('requester', { pulse: PULSE });
  const [tracker, code, chat] = conns;
  assert.deepEqual([tracker?.product, tracker?.status, tracker?.note], ['Pulse', 'ok', null]);
  assert.deepEqual([code?.product, code?.status, code?.rate], ['GitHub', 'off', 0]);
  assert.equal(chat?.status, 'warn', 'a system the factory does not connect is left alone');
});

test('buttons for Pulse and GitHub reach the server; the same buttons elsewhere stay as they were', async () => {
  const { app, sent, pressed } = await page('requester', { pulse: PULSE });
  app.DO.ctest?.('pulse');
  await settled();
  app.DO.ctest?.('chat');
  app.DO.cdisno?.('chat');
  assert.deepEqual(
    sent.map((one) => one.path),
    ['/api/connections/pulse/test'],
  );
  assert.deepEqual(pressed, ['ctest chat', 'cdisno chat']);
});

test('"Keep it" closes our own question and does not reach the design', async () => {
  const { app, panel, pressed } = await page('requester', { pulse: PULSE });
  app.DO.cdis?.('pulse');
  assert.match(panel('conn', 'tracker')?.body ?? '', /Disconnect Pulse\?/);
  app.DO.cdisno?.('');
  assert.doesNotMatch(panel('conn', 'tracker')?.body ?? '', /Disconnect Pulse\?/);
  assert.deepEqual(pressed, []);
});

test('an admin who opens a role sees the people and can change them', async () => {
  const { panel, asked } = await page('admin');
  assert.ok(asked.includes('/api/people'));
  assert.match(panel('who', 'viewer')?.body ?? '', /ana@example\.com/);
  assert.equal(
    panel('who', 'builder')?.title,
    "the design's access builder",
    'an agent, not a role',
  );
});

test('anyone else sees the role as before, and the people are never asked for', async () => {
  const { panel, asked } = await page('owner');
  assert.equal(panel('who', 'viewer')?.title, "the design's access viewer");
  assert.ok(!asked.includes('/api/people'));
});

test('back from GitHub, the page opens where the repo is chosen', async () => {
  const { app } = await page('requester', { pickRepo: true });
  assert.equal(app.S.route, 'connectors');
  assert.deepEqual(app.S.panel, { kind: 'conn', id: 'code' });
});

test('with nothing to choose, the page stays where it is', async () => {
  const { app } = await page('requester');
  assert.equal(app.S.route, 'live');
});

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
