import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askSession, OFFLINE } from './session.ts';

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
