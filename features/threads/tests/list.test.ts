/** What a page of threads can be asked for. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { pageQuery, shownIn } from '../page-query.ts';

const cursor = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

test('a cursor holds a date and an id, and anything else is refused', () => {
  const good = cursor(['2026-01-01T00:00:00.000Z', 't1']);
  assert.deepEqual(pageQuery({ cursor: good }), { limit: 30, cursor: good });
  for (const bad of [
    ['nope', 't1'],
    ['2026-01-01T00:00:00.000Z'],
    ['', ''],
    {},
    ['now', 't1'],
    ['2026-02-30T00:00:00.000Z', 't1'],
  ]) {
    assert.throws(() => pageQuery({ cursor: cursor(bad) }), BadRequest);
  }
  assert.throws(
    () => pageQuery({ cursor: cursor(['2026-01-01T00:00:00.000Z', '\0']) }),
    BadRequest,
  );
});

test('completed threads are hidden until they are asked for', () => {
  assert.ok(!shownIn(undefined).includes('done'));
  assert.ok(shownIn(undefined).includes('chat'));
  assert.deepEqual(shownIn('done,waiting'), ['waiting', 'done']);
  assert.deepEqual(shownIn(''), []);
  for (const bad of ['closed', 'done,', 'done waiting']) {
    assert.throws(() => shownIn(bad), BadRequest);
  }
});
