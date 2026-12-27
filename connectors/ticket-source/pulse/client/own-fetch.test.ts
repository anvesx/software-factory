/** The board can be given its own way to reach Pulse, so a test needs no server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card, TOKEN } from '../fake-pulse.ts';
import { pulseTickets } from '../pulse-tickets.ts';

test('the board asks through the fetch it was given', async () => {
  const asked: string[] = [];
  const fetch = async (url: unknown) => {
    asked.push(String(url));
    return Response.json({ items: [card('A-1')] });
  };
  const board = pulseTickets({
    url: 'https://pulse.example',
    token: TOKEN,
    projectId: 'project-1',
    people: {},
    now: () => 0,
    fetch,
  });
  assert.deepEqual(
    (await board.list()).map(({ id }) => id),
    ['A-1'],
  );
  assert.deepEqual(asked, ['https://pulse.example/api/tasks?projectId=project-1']);
});
