/** The marks a page of messages can start from. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import { messagePage } from '../message-page.ts';

test('a mark is a whole number that a thread can reach, and only one is given', () => {
  assert.deepEqual(messagePage({ after: '3' }), { after: 3 });
  assert.deepEqual(messagePage({}), {});
  for (const after of ['1e30', '99999999999999999999', '0', '-1', '1.5', 'x', '', '0x10', '1e3']) {
    assert.throws(() => messagePage({ after }), BadRequest, after);
  }
  assert.throws(() => messagePage({ after: '1', before: '2' }), BadRequest);
});
