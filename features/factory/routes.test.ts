/** Factory routes reject malformed changes and preserve a no-op write. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { factoryRoutes } from './routes.ts';

const running = { stopped: false, by: null, at: null, note: '' };
const me = { id: 'a', email: 'admin@x.test', name: 'Admin', role: 'admin' as const };

test('the factory routes use view and stop-factory, and validate writes', async () => {
  const writes: unknown[][] = [];
  const routes = factoryRoutes({
    read: async () => running,
    set: async (...args) => {
      writes.push(args);
      return { stopped: args[0], by: args[1], at: '2026-01-01T00:00:00.000Z', note: args[2] };
    },
  });
  assert.deepEqual(
    routes.map((route) => route.needs),
    ['view', 'stop-factory'],
  );
  const post = routes.at(1);
  if (!post) throw new Error('The write route is missing');
  assert.deepEqual(
    await post.handle({ me, params: {}, query: {}, body: { stopped: true, note: 'repairing' } }),
    { stopped: true, by: me.email, at: '2026-01-01T00:00:00.000Z', note: 'repairing' },
  );
  await assert.rejects(
    post.handle({ me, params: {}, query: {}, body: { stopped: 'true' } }),
    BadRequest,
  );
  assert.deepEqual(writes, [[true, me.email, 'repairing']]);
});
