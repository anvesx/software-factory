/** A fixed address must come before a `:id` address that would also take it. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { threadRoutes } from '../routes.ts';
import type { ThreadsDeps } from '../routes-types.ts';

test('syncing threads is not read as changing a thread called "sync"', () => {
  const posts = threadRoutes({} as ThreadsDeps)
    .filter((route) => route.method === 'POST')
    .map((route) => route.path);

  assert.ok(posts.indexOf('/api/threads/sync') < posts.indexOf('/api/threads/:id'));
});
