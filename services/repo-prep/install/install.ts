/** Runs one install in a fresh locked folder, and moves the folder in place only when it is whole. */
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { RepoNotReady } from '../not-ready.ts';
import type { InstallFiles } from './install-files.ts';
import { checkPackages, writeInstallFiles } from './install-folder.ts';

const TIME_LIMIT_MS = 15 * 60_000;
const SHOWN_OUTPUT = 1000;

export async function install(
  sandbox: Sandbox,
  target: string,
  command: string[],
  files: InstallFiles,
): Promise<string> {
  await mkdir(path.dirname(target), { recursive: true });
  const fresh = await mkdtemp(`${target}-`);
  try {
    await writeInstallFiles(fresh, files);
    await runInstall(sandbox, fresh, command);
    await checkPackages(fresh);
    await moveInPlace(fresh, target);
    return target;
  } finally {
    // After a good move there is nothing left here to remove.
    await rm(fresh, { recursive: true, force: true });
  }
}

async function runInstall(sandbox: Sandbox, folder: string, command: string[]): Promise<void> {
  // npm keeps its cache and logs in the home folder, and the lock closes the real one.
  const home = path.join(folder, '.install-home');
  await mkdir(home);
  const { exitCode, output, timedOut } = await sandbox.run({
    command: '/usr/bin/env',
    args: [`HOME=${home}`, ...command],
    cwd: folder,
    writable: [folder],
    network: 'model-door',
    timeoutMs: TIME_LIMIT_MS,
  });
  const end = output.slice(-SHOWN_OUTPUT);
  if (timedOut) throw new RepoNotReady(`Install took longer than 15 minutes: ${end}`);
  if (exitCode !== 0) throw new RepoNotReady(`Install failed: ${end}`);
  await rm(home, { recursive: true });
}

async function moveInPlace(fresh: string, target: string): Promise<void> {
  try {
    await rename(fresh, target);
  } catch (error) {
    // Another factory process may have finished the same install first.
    if (!existsSync(target)) throw error;
  }
}
