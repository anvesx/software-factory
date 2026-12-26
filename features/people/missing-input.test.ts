/** People routes: a request with no body or no id is refused, and a good one says ok. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { setup, user } from './fixtures.ts';

const people = () => [user('root', 'admin'), user('bob', 'viewer')];

test('a body that is not an object is refused', async () => {
  const { call, calls } = setup(people());
  for (const body of [undefined, null, 'text', 7]) {
    await assert.rejects(call('POST /api/people', { body }), BadRequest);
    await assert.rejects(call('POST /api/people/:id', { params: { id: 'bob' }, body }), BadRequest);
  }
  assert.deepEqual(calls, []);
});

test('a request without an id is refused', async () => {
  const { call } = setup(people());
  await assert.rejects(call('POST /api/people/:id', { body: { role: 'owner' } }), BadRequest);
  await assert.rejects(call('GET /api/people/:id/history'), BadRequest);
});

test('the longest email allowed has 254 characters', async () => {
  const { call } = setup(people());
  const email = (length: number) => `${'a'.repeat(length - '@x.test'.length)}@x.test`;
  const invite = (length: number) =>
    call('POST /api/people', { body: { email: email(length), role: 'viewer' } });
  assert.deepEqual(await invite(254), { ok: true });
  await assert.rejects(invite(255), BadRequest);
});

test('a stored change answers ok', async () => {
  const { call } = setup(people());
  const input = { params: { id: 'bob' }, body: { role: 'owner' } };
  assert.deepEqual(await call('POST /api/people/:id', input), { ok: true });
});
