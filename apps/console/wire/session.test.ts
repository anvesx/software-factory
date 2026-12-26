import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askSession, OFFLINE, sayWhenSlow } from './session.ts';

test('the page keeps asking who this is, and says so, until the server answers', async () => {
  const session = { me: null, allowed: [], signInAs: ['owner@factory.local'] };
  const said: (string | null)[] = [];
  let asked = 0;
  const get = async <T>() => {
    asked += 1;
    if (asked < 3) throw new Error('down');
    return session as T;
  };
  const answer = await askSession(
    { get },
    (problem) => said.push(problem),
    async () => undefined,
  );
  assert.equal(answer, session);
  assert.deepEqual(said, [OFFLINE, OFFLINE, null]);
});

test('a wait that takes too long is said on the page, and taken back when it ends', async () => {
  const said: (string | null)[] = [];
  const slow = new Promise((done) => setTimeout(() => done('here'), 40));
  assert.equal(await sayWhenSlow(slow, (problem) => said.push(problem), 5), 'here');
  assert.deepEqual(said, [OFFLINE, null]);
});

test('a quick answer says nothing about being slow', async () => {
  const said: (string | null)[] = [];
  await sayWhenSlow(Promise.resolve(), (problem) => said.push(problem), 5);
  await new Promise((done) => setTimeout(done, 20));
  assert.deepEqual(said, [null]);
});
