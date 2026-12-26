/** Every choice the local factory makes, in one place. Plain data, so a test can change any of it. */
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PulseOptions } from '#connectors/ticket-source/pulse/pulse-tickets.ts';
import type { Role } from '#contracts/api/console.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { CliWorker, Worker } from '#contracts/ports/agent.ts';
import { modelHosts } from './model-hosts.ts';
import { pulseSettings } from './pulse-settings.ts';
import { selfRepo } from './self-repo.ts';

export type Person = { email: string; name: string; role: Role };

export type Settings = {
  sourceDir: string;
  /** Holds the bare remote, the pull requests, the rooms, the notes and the signing key. */
  dataDir: string;
  ticketsDir: string;
  /** When this is set, tickets come from Pulse and `ticketsDir` is not read. */
  pulse: PulseOptions | undefined;
  homeDir: string;
  repo: RepoProfile;
  people: Person[];
  port: number;
  doorPort: number;
  database: string;
  runLimit: number;
  maxAttempts: number;
  maxFiles: number;
  buildMinutes: number;
  workers: {
    builders: Worker[];
    visible: Worker;
    hidden: Worker;
    reviewers: Worker[];
    reader: Worker;
  };
  stateDirs: Record<CliWorker, string[]>;
  privateDirs: string[];
  modelHosts: string[];
};

export function settings(): Settings {
  const sourceDir = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, '');
  const dataDir = path.join(sourceDir, '.factory');
  const homeDir = homedir();
  const at = (...names: string[]) => names.map((name) => path.join(homeDir, name));
  const kiro = at('.kiro', 'Library/Application Support/kiro-cli');
  return {
    sourceDir,
    dataDir,
    ticketsDir: path.join(sourceDir, 'tickets'),
    pulse: pulseSettings(process.env),
    homeDir,
    repo: selfRepo(sourceDir, path.join(dataDir, 'remote.git')),
    people: [
      { email: 'owner@factory.local', name: 'Owner', role: 'owner' },
      { email: 'approver@factory.local', name: 'Approver', role: 'owner' },
      { email: 'viewer@factory.local', name: 'Viewer', role: 'viewer' },
    ],
    port: 4310,
    doorPort: 4311,
    database: process.env.PGDATABASE ?? 'factory',
    runLimit: 2,
    maxAttempts: 3,
    maxFiles: 10,
    buildMinutes: 30,
    workers: {
      builders: ['gemini-flash', 'gemini-flash', 'gemini-flash'],
      visible: 'gemini-pro',
      hidden: 'gemini-pro',
      reviewers: ['gemini-pro'],
      reader: 'gemini-pro',
    },
    stateDirs: {
      ...{ opus: kiro, sonnet: kiro, glm: kiro, qwen: kiro },
      codex: at('.codex'),
      // Not used: it signs in through the Mac keychain, which the lock keeps shut.
      gemini: [],
    },
    privateDirs: [...at('.ssh', '.aws', '.config/gcloud', '.gnupg'), dataDir],
    modelHosts,
  } satisfies Settings;
}
