/** The access route: admins only, one row per role, and only active people are counted. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AccessView } from '#contracts/api/admin.ts';
import type { Role } from '#contracts/api/console.ts';
import type { User } from '#contracts/ports/accounts/people.ts';
import { accessRoutes } from './routes.ts';

const me = { id: 'a', email: 'admin@x.test', name: 'Admin', role: 'admin' as const };

const person = (id: string, role: Role | null, active = true): User => ({
  id,
  email: `${id}@x.test`,
  name: null,
  role,
  active,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastSignInAt: null,
});

async function ask(users: User[]) {
  const [route] = accessRoutes({ people: { list: async () => users } as never });
  if (!route) throw new Error('The access route is missing');
  const view = (await route.handle({ me, params: {}, query: {}, body: undefined })) as AccessView;
  return { route, view };
}

test('the route is for admins only, and a GET', async () => {
  const { route } = await ask([]);
  assert.deepEqual([route.method, route.path, route.needs], ['GET', '/api/access', 'manage-users']);
});

test('every role comes once, least trusted first, none allowed less than the one before', async () => {
  const { view } = await ask([]);
  assert.deepEqual(
    view.roles.map((row) => row.role),
    ['viewer', 'requester', 'approver', 'owner', 'admin'],
  );
  const counts = view.roles.map((row) => row.may.length);
  assert.deepEqual(
    counts,
    counts.toSorted((a, b) => a - b),
  );
  assert.deepEqual(view.roles[0]?.may, ['view']);
  assert.deepEqual(view.roles.at(-1)?.may, view.actions);
});

test('members are the active people with that role; a person with no role counts nowhere', async () => {
  const users = [
    person('a', 'admin'),
    person('b', 'viewer'),
    person('c', 'viewer'),
    person('d', 'viewer', false),
    person('e', null),
  ];
  const { view } = await ask(users);
  assert.deepEqual(
    view.roles.map((row) => [row.role, row.members]),
    [
      ['viewer', 2],
      ['requester', 0],
      ['approver', 0],
      ['owner', 0],
      ['admin', 1],
    ],
  );
});
