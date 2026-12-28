/** Gemini paths accept only an optional canonical UUID before the API version. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePath } from './vertex-helpers.ts';

const tail = '/v1beta/models/gemini-3.5-flash:generateContent';
const callId = '3c6b0c2f-502a-4d5d-905d-57a78341ef50';

test('the old path has no call id and a saved-call path returns its UUID', () => {
  assert.equal(parsePath(`/gemini${tail}`)?.callId, null);
  assert.equal(parsePath(`/gemini/calls/${callId}${tail}`)?.callId, callId);
});

test('anything other than a UUID is not a model path', () => {
  for (const id of ['no', `${callId}/more`, `${callId}%2Fmore`, '__proto__']) {
    assert.equal(parsePath(`/gemini/calls/${id}${tail}`), null);
  }
});
