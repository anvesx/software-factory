import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Redirect } from '#contracts/api/http.ts';
import { NotAllowed } from '#contracts/api/http.ts';
import { ann, bob, setup } from './test-rig/fixtures.ts';
import { APP } from './test-rig/test-services.ts';

const MINUTES = 60_000;

/** The state GitHub would send back after this person pressed sign in. */
async function started(call: ReturnType<typeof setup>['call'], me = ann) {
  const there = (await call('GET /github/start', { me })) as Redirect;
  return new URL(there.url).searchParams.get('state') ?? '';
}
const back = (state: string | undefined, me = ann) => ({
  me,
  query: state === undefined ? { code: 'c1' } : { code: 'c1', state },
});

test('a state of another person, changed, missing or made up is refused', async () => {
  const { call, calls, saved } = setup();
  saved.app = APP;
  const state = await started(call);
  const wrong = [back(state, bob), back(`${state}x`), back(undefined), back(''), back('e30.3')];
  for (const input of wrong) {
    await assert.rejects(call('GET /github/callback', input), NotAllowed);
    await assert.rejects(call('GET /github/created', input), NotAllowed);
  }
  assert.deepEqual([calls, saved.grants.size, saved.app], [[], 0, APP]);
});

test('a state made for one thing does not work for the other', async () => {
  const { call, calls, saved } = setup();
  saved.app = APP;
  await assert.rejects(call('GET /github/created', back(await started(call))), NotAllowed);
  const form = (await call('GET /github/app-form')) as { action: string };
  const state = new URL(form.action).searchParams.get('state') ?? '';
  await assert.rejects(call('GET /github/callback', back(state)), NotAllowed);
  assert.deepEqual(calls, []);
});

test('a state works for 15 minutes', async () => {
  const { call, clock, saved } = setup();
  saved.app = APP;
  const state = await started(call);
  const begin = clock.now.getTime();
  clock.now = new Date(begin + 15 * MINUTES);
  await assert.rejects(call('GET /github/callback', back(state)), NotAllowed);
  clock.now = new Date(begin + 15 * MINUTES - 1);
  await call('GET /github/callback', back(state));
  assert.equal(saved.grants.size, 1);
});
