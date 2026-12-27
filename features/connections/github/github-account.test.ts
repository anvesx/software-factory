/** A GitHub account belongs to one person here, so its approval can never count as another's. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Redirect } from '#contracts/api/http.ts';
import { BadRequest } from '#contracts/api/http.ts';
import { ann, bob, setup } from '../test-rig/fixtures.ts';
import { APP, GRANT } from '../test-rig/test-services.ts';

type Setup = ReturnType<typeof setup>;

async function signIn({ call }: Setup, me: typeof ann) {
  const there = new URL(((await call('GET /github/start', { me })) as Redirect).url);
  const query = { code: 'c1', state: there.searchParams.get('state') ?? '' };
  return call('GET /github/callback', { me, query });
}

test('a second person signing in with the same GitHub account is refused, with no grant', async () => {
  const connections = setup();
  connections.saved.app = APP;
  await signIn(connections, ann);
  await assert.rejects(signIn(connections, bob), (error: Error) => {
    assert.ok(error instanceof BadRequest);
    assert.match(error.message, /ann-gh already belongs to another person/);
    return true;
  });
  assert.deepEqual([...connections.saved.grants], [['ann', GRANT]]);
});

test('the same person may sign in again', async () => {
  const connections = setup();
  connections.saved.app = APP;
  await signIn(connections, ann);
  await signIn(connections, ann);
  assert.deepEqual([...connections.saved.accounts], [['ann', { id: 501, login: 'ann-gh' }]]);
});
