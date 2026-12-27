import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChangeBody, HistoryView, PeopleView } from '#contracts/api/people.ts';
import { LastAdmin, NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import { setup, user } from './fixtures.ts';

const people = () => [user('root', 'admin'), user('bob', 'viewer'), user('last', 'admin')];
const change = (id: string, body: ChangeBody) => ({ params: { id }, body });

test('only an admin may use any of the four routes', () => {
  const { routes } = setup([]);
  assert.deepEqual(routes.map((route) => `${route.method} ${route.path} ${route.needs}`).sort(), [
    'GET /api/people manage-users',
    'GET /api/people/:id/history manage-users',
    'POST /api/people manage-users',
    'POST /api/people/:id manage-users',
  ]);
});

test('the list marks the person who asks', async () => {
  const { call } = setup(people());
  const view = (await call('GET /api/people')) as PeopleView;
  assert.deepEqual(
    view.people.map((one) => [one.email, one.you]),
    [
      ['root@x.test', true],
      ['bob@x.test', false],
      ['last@x.test', false],
    ],
  );
});

test('an invite stores the email trimmed, in lower case, with the admin as author', async () => {
  const { call, calls } = setup(people());
  await call('POST /api/people', { body: { email: '  New.Person@X.Test ', role: 'approver' } });
  assert.deepEqual(calls, [['invite', 'new.person@x.test', 'approver', 'root@x.test']]);
});

test('a role change is written with the author and leaves the sessions open', async () => {
  const { call, calls } = setup(people());
  await call('POST /api/people/:id', change('bob', { role: 'owner' }));
  assert.deepEqual(calls, [['change', 'bob', { role: 'owner' }, 'root@x.test']]);
});

test('switching a person off ends their sessions after the change is stored', async () => {
  const { call, calls } = setup(people());
  await call('POST /api/people/:id', change('bob', { active: false }));
  await call('POST /api/people/:id', change('bob', { active: true }));
  assert.deepEqual(calls, [
    ['change', 'bob', { active: false }, 'root@x.test'],
    ['endAll', 'bob'],
    ['change', 'bob', { active: true }, 'root@x.test'],
  ]);
});

test('the last admin and an unknown person are refused by the store, and nobody is signed out', async () => {
  const { call, calls } = setup(people());
  const off = { active: false };
  await assert.rejects(call('POST /api/people/:id', change('last', off)), LastAdmin);
  await assert.rejects(call('POST /api/people/:id', change('nobody', off)), NoSuchPerson);
  await assert.rejects(call('GET /api/people/:id/history', { params: { id: 'x' } }), NoSuchPerson);
  assert.deepEqual(calls, []);
});

test('the history is shown newest first and the store is left as it was', async () => {
  const events = [1, 2, 3].map((n) => ({ at: `2026-01-0${n}`, by: 'root@x.test', note: `${n}` }));
  const { call } = setup(people(), events);
  const view = (await call('GET /api/people/:id/history', {
    params: { id: 'bob' },
  })) as HistoryView;
  assert.deepEqual(
    view.events.map((event) => event.note),
    ['3', '2', '1'],
  );
  assert.equal(events[0]?.note, '1');
});
