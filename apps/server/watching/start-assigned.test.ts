/** The watcher is told "refused" only when asking again would not help by itself. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { FullConnection } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { RunExists } from '#contracts/ports/work/run-store.ts';
import { StartRefused } from '#services/watcher/watcher.ts';
import { assignedStarter } from './start-assigned.ts';

const connection = { userId: 'user-1' } as FullConnection;
const people = { list: async () => [{ id: 'user-1', email: 'asha@example.com' }] };

test('the run is started for the person the card is assigned to', async () => {
  const asked: unknown[] = [];
  const start = assignedStarter(people, async (request) => {
    asked.push(request);
    return 'run-1';
  });
  assert.equal(await start(connection, 'V1-900'), 'run-1');
  const owner = { id: 'user-1', email: 'asha@example.com' };
  assert.deepEqual(asked, [{ owner, ticketId: 'V1-900' }]);
});

const refusals = [
  new BadRequest('V1-900 waits for V1-899'),
  new NotFound('There is no ticket V1-900'),
  new RunExists('V1-900'),
  new NotConnected('GitHub'),
];
for (const refusal of refusals) {
  test(`${refusal.name} becomes a refusal with the same words`, async () => {
    const start = assignedStarter(people, () => Promise.reject(refusal));
    await assert.rejects(start(connection, 'V1-900'), (error: Error) => {
      assert(error instanceof StartRefused);
      assert.equal(error.message, refusal.message);
      return true;
    });
  });
}

test('any other failure passes through, so the card is tried again', async () => {
  const down = new Error('Pulse did not answer');
  const start = assignedStarter(people, () => Promise.reject(down));
  await assert.rejects(start(connection, 'V1-900'), (error) => error === down);
});

test('a person who is no longer there is a refusal', async () => {
  const start = assignedStarter({ list: async () => [] }, async () => 'run-1');
  await assert.rejects(start(connection, 'V1-900'), StartRefused);
});
