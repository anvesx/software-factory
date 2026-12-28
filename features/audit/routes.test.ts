/** The audit route: admins only, 50 rows by default, strict about the window it is asked for. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AuditEntry } from '#contracts/api/admin.ts';
import { BadRequest } from '#contracts/api/http.ts';
import type { AuditWindow } from '#contracts/ports/accounts/audit-log.ts';
import { auditRoutes } from './routes.ts';

const me = { id: 'a', email: 'admin@x.test', name: 'Admin', role: 'admin' as const };
const entry: AuditEntry = {
  at: '2026-01-01T00:00:00.000Z',
  who: 'factory',
  kind: 'run',
  did: 'new to received',
  on: 'r1',
  why: 'Run opened',
};

function rig() {
  const asked: { customerId?: string; window?: AuditWindow } = {};
  const [route] = auditRoutes({
    customerId: 'devx',
    audit: {
      page: async (customerId, window) => {
        Object.assign(asked, { customerId, window });
        return { entries: [entry], total: 120 };
      },
    },
  });
  if (!route) throw new Error('The audit route is missing');
  const get = (query: Record<string, string> = {}) =>
    route.handle({ me, params: {}, query, body: undefined });
  return { route, get, asked };
}

test('the route is for admins only, and a GET', () => {
  const { route } = rig();
  assert.deepEqual([route.method, route.path, route.needs], ['GET', '/api/audit', 'manage-users']);
});

test('without a window it sends the first 50 and says which window it sent', async () => {
  const { get, asked } = rig();
  assert.deepEqual(await get(), { entries: [entry], total: 120, limit: 50, offset: 0 });
  assert.deepEqual(asked, { customerId: 'devx', window: { limit: 50, offset: 0 } });
});

test('a window is passed on to the store as asked', async () => {
  const { get, asked } = rig();
  await get({ limit: '100', offset: '100' });
  assert.deepEqual(asked.window, { limit: 100, offset: 100 });
});

test('any other window is refused before the store is asked', async () => {
  const { get, asked } = rig();
  const bad = [{ limit: '0' }, { limit: '101' }, { limit: '' }, { limit: '5.0' }, { limit: '1e1' }];
  const worse = [{ offset: '-1' }, { offset: ' 5' }, { offset: 'x' }, { offset: '9999999999' }];
  for (const query of [...bad, ...worse]) await assert.rejects(get(query), BadRequest);
  assert.equal(asked.window, undefined);
});
