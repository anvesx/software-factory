import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import { setup, user } from './fixtures.ts';

const people = () => [user('root', 'admin'), user('bob', 'viewer')];

test('an invite without a real email or a known role is refused', async () => {
  const { call, calls } = setup(people());
  const bad = [
    {},
    { email: 'a@x.test' },
    { email: 'a@x.test', role: 'king' },
    { email: 'a@x.test', role: 'constructor' },
    { email: 'a@x.test', role: null },
    { role: 'viewer' },
    ...['', ' ', 'ax.test', 'a@b@x.test', '@x.test', 'a@', 'a b@x.test', 7, null, ['a@x.test']].map(
      (email) => ({ email, role: 'viewer' }),
    ),
    { email: `${'a'.repeat(320)}@x.test`, role: 'viewer' },
  ];
  for (const body of bad) {
    await assert.rejects(call('POST /api/people', { body }), BadRequest, JSON.stringify(body));
  }
  assert.deepEqual(calls, []);
});

test('a change must name a known role or a yes or no, and nothing else', async () => {
  const { call, calls } = setup(people());
  const bad = [
    {},
    { role: 'king' },
    { role: null },
    { active: 'no' },
    { active: null },
    { role: 'viewer', active: 0 },
    { email: 'other@x.test' },
    { role: 'viewer', email: 'other@x.test' },
  ];
  for (const body of bad) {
    const input = { params: { id: 'bob' }, body };
    await assert.rejects(call('POST /api/people/:id', input), BadRequest, JSON.stringify(body));
  }
  assert.deepEqual(calls, []);
});

test('an admin cannot lower their own role or switch themselves off', async () => {
  const { call, calls } = setup(people());
  const own = (body: object) => call('POST /api/people/:id', { params: { id: 'root' }, body });
  await assert.rejects(own({ role: 'owner' }), NotAllowed);
  await assert.rejects(own({ active: false }), NotAllowed);
  await assert.rejects(own({ role: 'admin', active: false }), NotAllowed);
  assert.deepEqual(calls, []);
  await own({ role: 'admin' });
  assert.equal(calls.length, 1);
});
