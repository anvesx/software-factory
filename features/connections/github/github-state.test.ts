import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Redirect } from '#contracts/api/http.ts';
import { NotAllowed } from '#contracts/api/http.ts';
import { ann, bob, setup, signInStart } from '../test-rig/fixtures.ts';
import { APP } from '../test-rig/test-services.ts';

const PAGE = '/settings/connectors/github';

test('a wrong, old or other-user sign-in state is refused and saves nothing', async () => {
  const { call, calls, saved } = setup();
  saved.app = APP;
  const { state } = await signInStart(call);
  const tries = [
    { me: bob, query: { code: 'c1', state } },
    { me: ann, query: { code: 'c1', state: 'forged' } },
    { me: ann, query: { code: 'c1', next: 'https://evil.test' } },
  ];
  for (const input of tries) {
    await assert.rejects(call('GET /github/callback', input), NotAllowed);
  }
  assert.deepEqual([calls, saved.grants.size, saved.accounts.size], [[], 0, 0]);
});

test('a wrong App state is refused, and a good one ignores any redirect in the query', async () => {
  const { call, calls, saved } = setup();
  const form = (await call('GET /github/app-form')) as { action: string };
  const state = new URL(form.action).searchParams.get('state') ?? '';
  const other = { me: bob, query: { code: 'c9', state } };
  await assert.rejects(call('GET /github/created', other), NotAllowed);
  assert.deepEqual([calls, saved.app], [[], null]);
  const query = { code: 'c9', state, next: 'https://evil.test', redirect: 'https://evil.test' };
  const back = (await call('GET /github/created', { query })) as Redirect;
  assert.equal(back.url, PAGE);
});
