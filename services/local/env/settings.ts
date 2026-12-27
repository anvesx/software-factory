/** Every choice the local factory makes, in one place. Plain data, so a test can change any of it. */
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { selfRepo } from '../worlds/self-repo.ts';

export type Settings = {
  sourceDir: string;
  /** Holds the rooms, the prepared repos, factory.env and the two keys. Never committed. */
  dataDir: string;
  /** The accounts the factory itself uses: Google, Gemini, the allowed Pulse servers. */
  envFile: string;
  /** The Python that holds the Antigravity SDK. */
  python: string;
  homeDir: string;
  /** The factory's own repo. Any other repo describes itself in its factory.json. */
  repo: RepoProfile;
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
  privateDirs: string[];
};

export function settings(): Settings {
  const sourceDir = fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/, '');
  const dataDir = path.join(sourceDir, '.factory');
  const homeDir = homedir();
  const at = (...names: string[]) => names.map((name) => path.join(homeDir, name));
  return {
    sourceDir,
    dataDir,
    envFile: path.join(dataDir, 'factory.env'),
    python: path.join(sourceDir, '.venv-antigravity/bin/python'),
    homeDir,
    repo: selfRepo(sourceDir, path.join(dataDir, 'remote.git')),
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
      hidden: 'gemini-checker',
      reviewers: ['gemini-pro'],
      reader: 'gemini-pro',
    },
    privateDirs: [
      ...at('.ssh', '.aws', '.config/gcloud', '.config/gh', '.gnupg', '.kiro', '.codex', '.claude'),
      dataDir,
    ],
  } satisfies Settings;
}
