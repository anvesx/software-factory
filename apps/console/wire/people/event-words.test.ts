/** The history of a person reads as sentences, not as field names. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventWords } from './event-words.ts';

test('each kind of change has plain words', () => {
  assert.equal(eventWords('invite'), 'Invited');
  assert.equal(eventWords('active to false'), 'Switched off');
  assert.equal(eventWords('active to true'), 'Switched on');
  assert.equal(eventWords('role to owner'), 'Role set to Owner');
});

test('two changes made at once are both said', () => {
  assert.equal(eventWords('role to viewer, active to true'), 'Role set to Viewer, Switched on');
});

test('a note it does not know is shown as it is', () => {
  assert.equal(eventWords('something else'), 'something else');
});
