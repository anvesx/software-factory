/** For tests: everyone shares one folder of tickets and one local repo. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localCodeHost } from '#connectors/code-host/local-git/code-host.ts';
import { fileTickets } from '#connectors/ticket-source/files/file-tickets.ts';
import type { Worlds } from '#services/worlds/worlds.ts';
import type { Settings } from '../env/settings.ts';

export function localWorlds({ dataDir, repo }: Settings, ticketsDir: string): Worlds {
  const files = fileTickets({
    ticketsDir,
    notesDir: path.join(dataDir, 'notes'),
    now: () => new Date(),
  });
  const tickets = { ...files, assignedTo: async () => [] };
  const codeHost = localCodeHost({
    remotePath: fileURLToPath(repo.remoteUrl),
    pullsDir: path.join(dataDir, 'pulls'),
  });
  return {
    tickets: async () => tickets,
    board: async () => ({ tickets, repo }),
    full: async () => ({ tickets, repo, codeHost }),
  };
}
