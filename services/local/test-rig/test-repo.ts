/** The shared repo and the one ready ticket that every test factory starts with. */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { text } from '#connectors/ticket-source/files/temp-tickets.ts';
import { makeRemote } from '#packages/test-kit/repo.ts';

export function sharedRemote() {
  return makeRemote({
    // These two make a connected repo count as the factory's own, so nothing is installed.
    'package.json': '{ "name": "devx-factory", "type": "module" }\n',
    'tools/gate.ts': 'export {};\n',
    'greet.mjs': "export const greet = () => 'hello';\n",
    'test/base.test.mjs': "import test from 'node:test';\ntest('base', () => {});\n",
  });
}

export async function oneTicket(root: string): Promise<string> {
  const ticketsDir = path.join(root, 'tickets');
  const ticket = text('V1-900', {
    type: 'small-feature',
    requester: 'owner@factory.local',
    blockedBy: '',
    paths: 'greet.mjs, test',
  });
  await mkdir(ticketsDir);
  await writeFile(path.join(ticketsDir, 'V1-900.md'), ticket);
  return ticketsDir;
}
