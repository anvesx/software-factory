/** Installs once for each install command and set of files, however many runs ask at once. */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { install } from './install.ts';
import type { InstallFiles } from './install-files.ts';

export type CachedInstall = {
  sandbox: Sandbox;
  cacheDir: string;
  command: string[];
  files: InstallFiles;
  running: Map<string, Promise<string>>;
};

export async function cachedInstall({
  sandbox,
  cacheDir,
  command,
  files,
  running,
}: CachedInstall): Promise<string> {
  const key = createHash('sha256')
    .update(JSON.stringify([command, files]))
    .digest('hex');
  const target = path.join(cacheDir, key);
  // Only a finished install is ever renamed to this place.
  if (existsSync(target)) return target;

  const already = running.get(key);
  if (already) return already;
  const started = install(sandbox, target, command, files).finally(() => running.delete(key));
  running.set(key, started);
  return started;
}
