/** People who are turned away learn why on the sign-in page, and the log tells us more. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

const clears = /factory_try=;[^,]*Max-Age=0/;

test('each refusal lands on the sign-in page with its own cause and no session', async (t) => {
  const logged = t.mock.method(console, 'warn', () => undefined);
  const { signIn, rows } = await start(t);
  const off = rows.find(({ email }) => email === 'vic@x.test');
  Object.assign(off ?? {}, { active: false });
  const causes = { 'bad@x.test': 'refused', 'taken@x.test': 'conflict', 'vic@x.test': 'disabled' };
  for (const [email, cause] of Object.entries(causes)) {
    const { back, cookie } = await signIn(email);
    assert.equal(back.status, 303, email);
    assert.equal(back.headers.location, `/signin?denied=${cause}`);
    assert.match(String(back.headers['set-cookie']), clears);
    assert.equal(cookie, '');
  }
  const log = logged.mock.calls.map((call) => call.arguments.join(' ')).join('\n');
  assert.match(log, /refused.*unknown person/);
  assert.doesNotMatch(log, /state\d|nonce\d|verifier\d|@x\.test/);
});
