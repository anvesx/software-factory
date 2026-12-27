import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

const signedOut = { me: null, waiting: null, allowed: [], signInAs: ['ann@x.test'] };
const clears = /factory_try=;[^,]*Max-Age=0/;

test('signing in gives a session that shows id, name, role and allowed actions', async (t) => {
  const { send, signIn, finished } = await start(t);
  const first = await send('GET', '/auth/start?as=ann@x.test');
  assert.match(
    String(first.headers['set-cookie']),
    /^factory_try=[^;]+; HttpOnly; SameSite=Lax; Path=\/; Max-Age=600$/,
  );
  const { back, cookie } = await signIn();
  assert.equal(back.headers.location, '/');
  const set = String(back.headers['set-cookie']);
  assert.match(set, /factory_session=\w+; HttpOnly; SameSite=Lax; Path=\/; Max-Age=43200(,|$)/);
  assert.match(set, clears);
  assert.deepEqual(finished, [{ state: 'state2', nonce: 'nonce2', verifier: 'verifier2' }]);
  assert.deepEqual(JSON.parse((await send('GET', '/api/session', { cookie })).text), {
    me: { id: 'id-ann', email: 'ann@x.test', name: 'Ann', role: 'requester' },
    waiting: null,
    allowed: ['view', 'start', 'answer', 'connect'],
    signInAs: ['ann@x.test'],
  });
});

test('a callback with another state, no try or a broken try is refused', async (t) => {
  const { send, finished } = await start(t);
  const first = await send('GET', '/auth/start?as=ann@x.test');
  const cookie = String(first.headers['set-cookie']).split(';')[0] ?? '';
  const url = '/auth/callback?who=ann@x.test';
  const wrong = [
    { url: `${url}&state=other`, cookie },
    { url, cookie },
    { url: `${url}&state=state1`, cookie: '' },
    { url: `${url}&state=undefined`, cookie: 'factory_try=e30' },
    ...['%', 'null', '%7B%7D', 'bnVsbA', '{"state":"state1"}'].map((broken) => ({
      url: `${url}&state=state1`,
      cookie: `factory_try=${broken}`,
    })),
  ];
  for (const { url, cookie } of wrong) {
    const reply = await send('GET', url, { cookie });
    assert.equal(reply.status, 403, `${url} ${cookie}`);
    assert.match(String(reply.headers['set-cookie']), clears);
    assert.doesNotMatch(String(reply.headers['set-cookie']), /factory_session/);
  }
  assert.deepEqual(finished, []);
});

test('a refused person gets a page with a way back, no session, and must start again', async (t) => {
  const { signIn } = await start(t);
  for (const email of ['bad@x.test', 'taken@x.test']) {
    const { back, cookie } = await signIn(email);
    assert.ok([403, 409].includes(back.status), email);
    assert.match(String(back.headers['content-type']), /^text\/html/);
    assert.match(back.text, /Back to the factory/);
    assert.match(String(back.headers['set-cookie']), clears);
    assert.equal(cookie, '');
  }
});

test('an ended session and a 12 hour old session no longer work', async (t) => {
  const { send, post, signIn, clock } = await start(t);
  const session = async (cookie: string) =>
    JSON.parse((await send('GET', '/api/session', { cookie })).text);
  const ended = await signIn();
  assert.equal((await post('/auth/end', ended.cookie)).status, 200);
  assert.deepEqual(await session(ended.cookie), signedOut);
  const old = await signIn();
  clock.now = new Date(clock.now.getTime() + 12 * 3600_000 - 1);
  assert.equal((await session(old.cookie)).me.email, 'ann@x.test');
  clock.now = new Date(clock.now.getTime() + 1);
  assert.deepEqual(await session(old.cookie), signedOut);
});
