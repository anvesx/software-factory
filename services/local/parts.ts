/** Makes every connector the factory needs, from the settings. */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentCli } from '#connectors/builder/agent-cli/agent-cli.ts';
import { localCodeHost } from '#connectors/code-host/local-git/code-host.ts';
import { localLock } from '#connectors/sandbox/local-lock/lock.ts';
import { localSigner } from '#connectors/signer/local-key/local-key.ts';
import { localRules } from '#connectors/text-filter/local-rules/local-rules.ts';
import { fileTickets } from '#connectors/ticket-source/files/file-tickets.ts';
import { pulseTickets } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import type { Agent, Worker } from '#contracts/ports/agent.ts';
import type { RunStore } from '#contracts/ports/run-store.ts';
import type { Sandbox } from '#contracts/ports/sandbox.ts';
import type { Settings } from './settings.ts';

export type Choices = { agent?: (sandbox: Sandbox) => Agent };

export type Parts = Awaited<ReturnType<typeof makeParts>>;

export async function makeFolders({ dataDir }: Settings): Promise<void> {
  for (const name of ['pulls', 'rooms', 'notes']) {
    await mkdir(path.join(dataDir, name), { recursive: true });
  }
}

export async function makeParts(
  settings: Settings,
  store: RunStore,
  doorPort: number,
  choices: Choices,
) {
  const { dataDir, homeDir, repo } = settings;
  const now = () => new Date();
  // The lock refuses a folder that is not there, and not every model tool is installed.
  const there = (dirs: string[]) => dirs.filter((dir) => existsSync(dir));
  const sandbox = localLock({ doorPort, homeDir, privateDirs: there(settings.privateDirs) });
  const stateDirs = Object.fromEntries(
    Object.entries(settings.stateDirs).map(([worker, dirs]) => [worker, there(dirs)]),
  ) as Record<Worker, string[]>;
  return {
    settings,
    store,
    now,
    customerId: 'local',
    workDir: path.join(dataDir, 'rooms'),
    sandbox,
    agent: choices.agent?.(sandbox) ?? agentCli({ sandbox, stateDirs, now: Date.now }),
    signer: await localSigner({ keyFile: path.join(dataDir, 'signer.key') }),
    filter: localRules(),
    tickets: settings.pulse
      ? pulseTickets({ ...settings.pulse, now: Date.now })
      : fileTickets({
          ticketsDir: settings.ticketsDir,
          notesDir: path.join(dataDir, 'notes'),
          now,
        }),
    codeHost: localCodeHost({
      remotePath: fileURLToPath(repo.remoteUrl),
      pullsDir: path.join(dataDir, 'pulls'),
    }),
  };
}
