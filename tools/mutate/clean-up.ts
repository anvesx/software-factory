/** Leaves nothing behind, however the tool ends: no temp folder and no running test. */
import { rmSync } from 'node:fs';

export const openFolders = new Set<string>();
/** Each test run is the leader of its own process group. */
export const runningGroups = new Set<number>();

export function cleanUpOnExit(): void {
  process.on('exit', () => {
    for (const group of runningGroups) stopGroup(group);
    for (const folder of openFolders) deleteFolder(folder);
  });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => process.exit(130));
  }
}

export function deleteFolder(folder: string): void {
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  openFolders.delete(folder);
}

/** Stops a test run together with everything it started. */
export function stopGroup(group: number): void {
  try {
    process.kill(-group, 'SIGKILL');
  } catch (error) {
    // It ended by itself just before. macOS says EPERM while the ended run is still listed.
    const code = (error as NodeJS.ErrnoException).code ?? '';
    if (!['ESRCH', 'EPERM'].includes(code)) throw error;
  }
}
