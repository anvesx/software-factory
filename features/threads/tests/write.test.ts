/** Creating a folder refuses a blank name, a taken name and the 101st folder. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Folder } from '#contracts/api/workspace/threads.ts';
import type { ThreadsDeps } from '../routes-types.ts';
import { createFolder } from '../routes-write.ts';

test('a new folder is saved under its trimmed name', async () => {
  const made = await create([], '  Billing ');

  assert.equal(made.name, 'Billing');
});

test('a folder is refused when its name is blank, taken, or one too many', async () => {
  await assert.rejects(create([], '   '), /1 to 80 characters/);
  await assert.rejects(create(['Billing'], 'billing'), /already have a folder/);
  const hundred = Array.from({ length: 100 }, (_, i) => `f${i}`);
  await assert.rejects(create(hundred, 'one more'), /at most 100 folders/);
});

async function create(held: string[], name: string): Promise<Folder> {
  const deps = {
    customerId: 'c',
    newId: () => 'id',
    now: () => new Date(0),
    folders: {
      list: async () => held.map((n) => ({ id: n, name: n })),
      create: async (_: unknown, folder: Folder) => folder,
    },
  } as unknown as ThreadsDeps;
  const me = { id: 'me' } as never;
  const request = { me, params: {}, query: {}, body: { name } };
  return (await createFolder(deps).handle(request)) as Folder;
}
