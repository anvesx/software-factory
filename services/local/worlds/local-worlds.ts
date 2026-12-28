/** For tests: everyone shares one folder of tickets and one local repo. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localCodeHost } from '#connectors/code-host/local-git/code-host.ts';
import { fileTickets } from '#connectors/ticket-source/files/file-tickets.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { git } from '#packages/git-room/git.ts';
import type { Worlds } from '#services/worlds/worlds.ts';
import type { Settings } from '../env/settings.ts';

export function localWorlds({ dataDir, repo }: Settings, ticketsDir: string): Worlds {
  const files = fileTickets({
    ticketsDir,
    notesDir: path.join(dataDir, 'notes'),
    now: () => new Date(),
  });
  const tickets = { ...files, assignedTo: async () => [] };
  const remotePath = fileURLToPath(repo.remoteUrl);
  const hostFor = codeHosts(remotePath, path.join(dataDir, 'pulls'));
  const { name, parentBranch } = repo;
  const place = { repo: name, repositoryId: null, parentBranch };
  const branchExists = (_: unknown, branch: string) => hasBranch(remotePath, branch);
  return {
    tickets: async () => tickets,
    board: async () => ({ tickets, repos: [place], branchExists }),
    full: async (run) => {
      const profile = { ...repo, parentBranch: run.parentBranch };
      return { tickets, repo: profile, codeHost: hostFor(run.parentBranch) };
    },
  };
}

/** One host for each branch and no more: a host makes its own changes wait for each other. */
function codeHosts(remotePath: string, pullsDir: string) {
  const made = new Map<string, CodeHost>();
  return (parentBranch: string): CodeHost => {
    const host = made.get(parentBranch) ?? localCodeHost({ remotePath, pullsDir, parentBranch });
    made.set(parentBranch, host);
    return host;
  };
}

async function hasBranch(remotePath: string, branch: string): Promise<boolean> {
  const ref = `refs/heads/${branch}`;
  const found = await git(['--git-dir', remotePath, 'for-each-ref', '--format=%(refname)', ref]);
  return found.split('\n').includes(ref);
}
