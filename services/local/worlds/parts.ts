/** Makes every connector the factory needs, from the settings. */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { gitHubAccount } from '#connectors/github-account/github-app/github-app.ts';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import { localSigner } from '#connectors/signer/local-key/local-key.ts';
import { localRules } from '#connectors/text-filter/local-rules/local-rules.ts';
import type { Choices } from '../env/choices.ts';
import type { FactoryEnv } from '../env/factory-env.ts';
import type { Settings } from '../env/settings.ts';
import type { Stores } from '../server/stores.ts';
import { makeAgent } from '../workers/agents.ts';
import { worldsFor } from './worlds-for.ts';

export type Parts = Awaited<ReturnType<typeof makeParts>>;

export async function makeFolders({ dataDir }: Settings): Promise<void> {
  for (const name of ['rooms', 'notes', 'repos']) {
    await mkdir(path.join(dataDir, name), { recursive: true });
  }
}

export async function makeParts({
  settings,
  stores,
  accounts,
  doors,
  choices,
}: {
  settings: Settings;
  stores: Stores;
  accounts: FactoryEnv;
  doors: { modelPort: number; registryPort: number };
  choices: Choices;
}) {
  const { dataDir, homeDir } = settings;
  const { modelPort, registryPort } = doors;
  const now = () => new Date();
  // The lock refuses a folder that is not there, and not every model tool is installed.
  const privateDirs = settings.privateDirs.filter((dir) => existsSync(dir));
  const sandbox = localLock({ doorPort: modelPort, homeDir, privateDirs });
  const gitHub = gitHubAccount({ now, ...(choices.fetch && { fetch: choices.fetch }) });
  return {
    settings,
    stores,
    store: stores.runs,
    people: stores.people,
    accounts,
    choices,
    now,
    customerId: 'local',
    workDir: path.join(dataDir, 'rooms'),
    sandbox,
    agent:
      choices.agent?.(sandbox) ??
      makeAgent({ settings, models: accounts.models, sandbox, doorPort: modelPort }),
    signer: await localSigner({ keyFile: path.join(dataDir, 'signer.key') }),
    filter: localRules(),
    gitHub,
    worlds:
      choices.worlds ?? worldsFor({ settings, stores, gitHub, registryPort, privateDirs, choices }),
  };
}
