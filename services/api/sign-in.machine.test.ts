import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from './test-server.ts';

const signedOut = { me: null, allowed: [], signInAs: ['ann@x.test'] };

test('signing in gives a session that shows name, role and allowed actions', async (t) => {
  const { send, signIn } = await start(t);
  const { back, cookie } = await signIn();
  assert.equal(back.status, 302);
  assert.equal(back.headers.location, '/');
  assert.match(
    String(back.headers['set-cookie']),
    /factory_session=\w+; HttpOnly; SameSite=Lax; Path=\/(,|$)/,
  );
  const session = await send('GET', '/api/session', { cookie });
  assert.deepEqual(JSON.parse(session.text), {
    me: { email: 'ann@x.test', name: 'Ann', role: 'requester' },
    allowed: ['view', 'start'],
    signInAs: ['ann@x.test'],
  });
});

test('a wrong state in the callback is refused', async (t) => {
  const { send } = await start(t);
  for (const cookie of ['factory_state=other', '']) {
    const reply = await send('GET', '/auth/callback?state=secret1&who=ann@x.test', { cookie });
    assert.equal(reply.status, 403);
    assert.doesNotMatch(String(reply.headers['set-cookie']), /factory_session/);
  }
});

test('a person without a role, or refused by the login, gets a plain page and no session', async (t) => {
  const { signIn } = await start(t);
  for (const email of ['nobody@x.test', 'bad@x.test']) {
    const { back, cookie } = await signIn(email);
    assert.equal(back.status, 403, email);
    assert.match(String(back.headers['content-type']), /^text\/plain/);
    assert.equal(cookie, '');
  }
});

test('an ended or old session no longer works', async (t) => {
  const route = {
    method: 'GET',
    path: '/api/runs',
    needs: 'view',
    handle: async () => [],
  } as const;
  const { send, post, signIn, clock } = await start(t, [route]);
  const ended = await signIn();
  assert.equal((await post('/auth/end', ended.cookie)).status, 200);
  assert.equal((await send('GET', '/api/runs', { cookie: ended.cookie })).status, 401);

  const old = await signIn();
  clock.now = new Date(clock.now.getTime() + 12 * 3600_000 - 1);
  assert.equal((await send('GET', '/api/runs', { cookie: old.cookie })).status, 200);
  clock.now = new Date(clock.now.getTime() + 1);
  assert.equal((await send('GET', '/api/runs', { cookie: old.cookie })).status, 401);
  const session = await send('GET', '/api/session', { cookie: old.cookie });
  assert.deepEqual(JSON.parse(session.text), signedOut);
});
