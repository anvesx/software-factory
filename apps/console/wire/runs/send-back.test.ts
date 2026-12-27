import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { fakeWire, settled } from '../fake-wire.ts';
import { runActions } from './run-actions.ts';

const noteSays = (value: string) =>
  Object.assign(globalThis, {
    document: { getElementById: () => ({ value, focus: () => undefined }) },
  });
afterEach(() => Reflect.deleteProperty(globalThis, 'document'));

test('a note goes back with the plan it is about, or the server refuses it', async () => {
  noteSays('  Name it wave.  ');
  const { wire, sent, run } = fakeWire();
  runActions(wire).sendnote?.('');
  await settled();
  const path = `/api/runs/${run.id}/send-back`;
  assert.deepEqual(sent, [{ path, body: { value: 'plan-1', text: 'Name it wave.' } }]);
  assert.equal(wire.app.S.note, null);
});

test('an empty note is not sent', async () => {
  noteSays('  ');
  const { wire, sent, toasts } = fakeWire();
  runActions(wire).sendnote?.('');
  await settled();
  assert.deepEqual(sent, []);
  assert.match(toasts.join(), /Write what to change first/);
});
