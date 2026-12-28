/** Test set-up: a connected repo held in memory, and an install that only writes one file. */
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { traps } from '#packages/test-kit/traps.ts';
import { repoPrep } from './repo-prep.ts';

export const settings = {
  install: ['npm', 'ci', '--ignore-scripts'],
  tidy: ['npm', 'run', 'format'],
  lintFiles: ['npx', 'eslint'],
  typeCheck: ['npx', 'tsc', '--noEmit'],
  testFiles: ['node', '--test', '--test-reporter=tap'],
  passedLine: 'ok \\d+ - {name}',
  failedLine: 'not ok \\d+ - {name}',
  assertedLine: "code: 'ERR_ASSERTION'",
  traps,
  fullCheck: ['npm', 'test'],
  protectedPaths: ['docs', 'package.json'],
};

export const files: Record<string, string> = {
  'factory.json': JSON.stringify(settings),
  'package.json': '{"name":"shop"}',
  'package-lock.json': '{"lockfileVersion":3}',
};

/** The real file, so a wrong name in the check cannot hide behind a made-up one. */
export const ownPackage = readFileSync(new URL('../../package.json', import.meta.url), 'utf8');

export const selfRepo: RepoProfile = {
  ...settings,
  name: 'factory',
  remoteUrl: 'file:///old',
  parentBranch: 'main',
  setup: ['cp', 'own'],
};
const ok: SandboxResult = { exitCode: 0, output: '', timedOut: false };

/** `install` may replace what the locked install command does. */
export async function start(
  t: TestContext,
  install: (cwd: string) => Promise<SandboxResult> = async () => ok,
) {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'repo-prep-')));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cacheDir = path.join(root, 'not-made-yet');
  const ran: SandboxCommand[] = [];
  const run = async (command: SandboxCommand) => {
    ran.push(command);
    await mkdir(path.join(command.cwd, 'node_modules'));
    await writeFile(path.join(command.cwd, 'node_modules/marker.txt'), 'installed');
    return install(command.cwd);
  };
  const prep = repoPrep({ sandbox: { run }, cacheDir, selfRepo });
  const profileFor = (repo: Record<string, string> = files) =>
    prep.profileFor({
      name: 'shop',
      remoteUrl: 'https://github.com/ana/shop.git',
      readFile: async (file) => repo[file] ?? null,
    });
  return { profileFor, ran, cacheDir };
}
