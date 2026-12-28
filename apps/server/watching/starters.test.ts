/** Who may have a run going: active people whose role allows "start". */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import type { User } from '#contracts/ports/accounts/people.ts';
import { boardsToWatch, startersFrom } from './starters.ts';

const user = (id: string, role: User['role'], active = true) => ({ id, role, active }) as User;

test('requesters and above are listed; viewers, role-less and switched-off people are not', async () => {
  const people = {
    list: async () => [
      user('requester', 'requester'),
      user('admin', 'admin'),
      user('viewer', 'viewer'),
      user('new', null),
      user('left', 'owner', false),
    ],
  };
  assert.deepEqual(await startersFrom(people)(), ['requester', 'admin']);
});

test('the board of someone lowered to viewer is not watched', async () => {
  const people = { list: async () => [user('ann', 'requester'), user('bo', 'viewer')] };
  const boards = {
    complete: async () => [{ userId: 'ann' }, { userId: 'bo' }] as FullConnection[],
  };
  assert.deepEqual(await boardsToWatch(people, boards)(), [{ userId: 'ann' }]);
});
