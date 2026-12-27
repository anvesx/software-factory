/** Whose GitHub account a finished sign-in belongs to. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connected } from '../test-rig/fixtures.ts';

const grant = { token: 'ghu_person', expiresAt: '2026-05-01T18:00:00.000Z' };

test('the account is read with the person’s own token, and nothing else is kept', async (t) => {
  const { account, asked } = await connected(t, () => ({ method, path }) => {
    if (method !== 'GET' || path !== '/user') return undefined;
    return { json: { id: 42, login: 'ana-gh', email: 'private@x.test' } };
  });
  assert.deepEqual(await account.whoIs(grant), { id: 42, login: 'ana-gh' });
  assert.deepEqual(
    asked.map((request) => request.login),
    ['Bearer ghu_person'],
  );
});
