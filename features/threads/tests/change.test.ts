/** Changing a thread checks each value, and folders and names are not for viewers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Role } from '#contracts/api/console.ts';
import { BadRequest, NotAllowed, NotFound } from '#contracts/api/http.ts';
import type { ThreadChange } from '#contracts/api/workspace/threads.ts';
import { threadRoutes } from '../routes.ts';
import type { ThreadsDeps } from '../routes-types.ts';

test('a thread takes a trimmed title, an own folder, and being archived', async () => {
  assert.deepEqual(await change({ title: ' Pay ' }), { title: 'Pay' });
  assert.deepEqual(await change({ folderId: 'mine' }), { folderId: 'mine' });
  assert.deepEqual(await change({ archived: true }), { archived: true });
});

test('a title that is empty, not text, or over 120 characters is refused', async () => {
  for (const title of ['', '  ', 7, null, ['x'], 'x'.repeat(5000), 'a\nb']) {
    await assert.rejects(change({ title }), new BadRequest('Title must be 1 to 120 characters.'));
  }
});

test('a folder that is not the person’s own is not found, and other types are refused', async () => {
  await assert.rejects(change({ folderId: 'nope' }), new NotFound('There is no such folder.'));
  for (const folderId of ['', 7, null, {}]) {
    await assert.rejects(change({ folderId }), new BadRequest('Folder id is required.'));
  }
  for (const archived of ['false', 0, null]) {
    await assert.rejects(change({ archived }), new BadRequest('Archived must be true or false.'));
  }
});

test('a viewer may read and sync, but not make a folder, rename, or make a thread by hand', async () => {
  const needs = Object.fromEntries(routes.map((r) => [`${r.method} ${r.path}`, r.needs]));

  assert.equal(needs['POST /api/folders'], 'start');
  assert.equal(needs['POST /api/folders/:id'], 'start');
  assert.equal(needs['POST /api/threads/:id'], 'start');
  assert.equal(needs['POST /api/threads/sync'], 'view');
  assert.equal(needs['GET /api/folders'], 'view');
  await assert.rejects(ask('/api/threads', { folderId: 'mine' }, 'viewer'), NotAllowed);
});

const saved: ThreadChange[] = [];
const routes = threadRoutes({
  customerId: 'c',
  allows: (role: Role) => role !== 'viewer',
  folders: {
    get: async (_: unknown, id: string) => (id === 'mine' ? { id, name: 'Mine' } : null),
    thread: async () => ({ id: 't', folderId: 'mine', runId: null }),
    change: async (_: unknown, id: string, value: ThreadChange) => {
      saved.push(value);
      return { id };
    },
  },
} as unknown as ThreadsDeps);

async function change(body: object): Promise<ThreadChange | undefined> {
  await ask('/api/threads/:id', body);
  return saved.at(-1);
}

async function ask(path: string, body: object, role: Role = 'requester'): Promise<unknown> {
  const route = routes.find((one) => one.method === 'POST' && one.path === path);
  const me = { id: 'me', email: 'me@x.test', name: 'Me', role };
  return route?.handle({ me, params: { id: 't' }, query: {}, body });
}
