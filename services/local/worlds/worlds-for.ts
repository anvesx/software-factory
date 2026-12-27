/** Gives each person's runs their own Pulse board and their own GitHub repository. */
import path from 'node:path';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import { repoPrep } from '#services/repo-prep/repo-prep.ts';
import type { Worlds } from '#services/worlds/worlds.ts';
import { ownerWorlds } from '#services/worlds/worlds.ts';
import type { Choices } from '../env/choices.ts';
import type { Settings } from '../env/settings.ts';
import type { Stores } from '../server/stores.ts';

export function worldsFor({
  settings,
  stores,
  gitHub,
  registryPort,
  privateDirs,
  choices,
}: {
  settings: Settings;
  stores: Stores;
  gitHub: GitHubAccount;
  registryPort: number;
  privateDirs: string[];
  choices: Choices;
}): Worlds {
  // Installing packages may reach npm and nothing else, so it gets a lock of its own.
  const installLock = localLock({ doorPort: registryPort, homeDir: settings.homeDir, privateDirs });
  const { profileFor } = repoPrep({
    sandbox: installLock,
    cacheDir: path.join(settings.dataDir, 'repos'),
    selfRepo: settings.repo,
  });
  return ownerWorlds({
    connections: stores.connections,
    people: stores.people,
    gitHub,
    profileFor,
    now: Date.now,
    ...(choices.fetch && { fetch: choices.fetch }),
    ...(choices.remoteUrlFor && { remoteUrlFor: choices.remoteUrlFor }),
  });
}
