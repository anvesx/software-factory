/** The bell's routes: own rows only, digits only, and the answers a person can act on. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';

const OK = { unread: 4 };

test('all three routes need only a signed-in person, and ask for the signed-in id', async () => {
  const { routes, call, asked } = rig();
  assert.deepEqual(
    routes.map((r) => r.needs),
    ['view', 'view', 'view'],
  );
  await call('GET', '/api/notifications', { query: { before: '50' } });
  await call('POST', '/api/notifications/:id/read', { params: { id: '7' }, body: {} });
  await call('POST', '/api/notifications/read-all', { body: { upTo: '9', userId: 'someone' } });
  assert.deepEqual(asked, [
    { userId: 'u1', before: '50' },
    { userId: 'u1', id: '7' },
    { userId: 'u1', upTo: '9' },
  ]);
});

test('the first page has no cursor', async () => {
  const { call, asked } = rig();
  assert.deepEqual(await call('GET', '/api/notifications'), {
    items: [],
    unread: 4,
    nextBefore: null,
  });
  assert.equal(asked[0]?.before, null);
});

test('marking read answers the unread count', async () => {
  const { call } = rig();
  assert.deepEqual(await call('POST', '/api/notifications/:id/read', { params: { id: '7' } }), OK);
  assert.deepEqual(await call('POST', '/api/notifications/read-all', { body: { upTo: '9' } }), OK);
});

test("another person's id and a missing id both answer not found", async () => {
  const { call } = rig(4, false);
  await assert.rejects(call('POST', '/api/notifications/:id/read', { params: { id: '7' } }), {
    name: 'NotFound',
  });
});

for (const bad of ['0', '01', '1.5', '-1', 'abc', '1234567890123456789', '', ' 1']) {
  test(`"${bad}" is refused before the store is asked`, async () => {
    const { call, asked } = rig();
    const refused = { name: 'BadRequest' };
    await assert.rejects(call('GET', '/api/notifications', { query: { before: bad } }), refused);
    await assert.rejects(
      call('POST', '/api/notifications/:id/read', { params: { id: bad } }),
      refused,
    );
    await assert.rejects(
      call('POST', '/api/notifications/read-all', { body: { upTo: bad } }),
      refused,
    );
    assert.deepEqual(asked, []);
  });
}

test('read-all without a body object is refused', async () => {
  const { call } = rig();
  await assert.rejects(call('POST', '/api/notifications/read-all', { body: null }), {
    name: 'BadRequest',
  });
  await assert.rejects(call('POST', '/api/notifications/read-all', { body: { upTo: 5 } }), {
    name: 'BadRequest',
  });
});
