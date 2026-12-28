/** A new thread takes its first message as its name, and keeps any name it already has. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ThreadChange, ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { nameThread } from '../name-thread.ts';
import type { SendDeps } from '../send.ts';

const ME = { id: 'me', email: 'me@x.test', name: 'Me', role: 'owner' } as const;

async function named(title: string, text: string) {
  const changes: ThreadChange[] = [];
  const change = async (_: unknown, __: string, value: ThreadChange) => changes.push(value);
  const deps = { customerId: 'c', folders: { change } } as unknown as SendDeps;
  await nameThread(deps, ME, { id: 't', title } as ThreadSummary, text);
  return changes;
}

test('the first message names the thread on one line', async () => {
  assert.deepEqual(await named('New thread', '  Add wave()\n to greet  '), [
    { title: 'Add wave() to greet' },
  ]);
});

test('a long message is cut without splitting a character', async () => {
  const [change] = await named('New thread', '\u{1F44B}'.repeat(60));
  assert.equal(change?.title, '\u{1F44B}'.repeat(48));
});

test('a thread that has a name keeps it', async () => {
  assert.deepEqual(await named('Fix the thing', 'something else'), []);
});
