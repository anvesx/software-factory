/** Who may have a run going: active people whose role allows "start". */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { User } from '#contracts/ports/people.ts';
import { startersFrom } from './starters.ts';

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
