/** Proves the account errors reach the user with their own sentence, and the headers stay strict. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConnectionBusy } from '#contracts/api/http.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { LastAdmin, NoSuchPerson, PersonExists } from '#contracts/ports/accounts/people.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { start } from '../test-rig/test-server.ts';

const refusals: [Error, number][] = [
  [new PersonExists('ann@x.test'), 409],
  [new LastAdmin(), 409],
  [new NoSuchPerson(), 404],
  [new NotConnected('GitHub'), 409],
  [new ConnectionBusy('A run is using it'), 409],
  [new PulseRefused('Pulse did not accept this token'), 422],
  [new GitHubRefused('GitHub did not accept this code'), 422],
];

test('each account error has its status and its own sentence', async (t) => {
  const routes = refusals.map(([error], n) => ({
    method: 'GET' as const,
    path: `/api/${n}`,
    needs: 'view' as const,
    handle: () => Promise.reject(error),
  }));
  const { send, signIn } = await start(t, routes);
  const { cookie } = await signIn();
  for (const [n, [error, status]] of refusals.entries()) {
    const reply = await send('GET', `/api/${n}`, { cookie });
    assert.equal(reply.status, status, error.name);
    assert.deepEqual(JSON.parse(reply.text), { error: error.message });
  }
});

test('the page may send a form to GitHub and to itself, and nowhere else', async (t) => {
  const { send } = await start(t);
  assert.equal(
    (await send('GET', '/')).headers['content-security-policy'],
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' https://github.com",
  );
});

test('on https every cookie is marked Secure', async (t) => {
  const { send, signIn } = await start(t, [], 'https://factory.test');
  const first = await send('GET', '/auth/start');
  const { back } = await signIn();
  const cookies = [first, back].flatMap((reply) => reply.headers['set-cookie'] ?? []);
  assert.equal(cookies.length, 3);
  for (const cookie of cookies) assert.match(cookie, /; Secure/);
});
