/** A copy of the repo in a temp folder, so the checkout itself is never changed. */
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { deleteFolder, openFolders } from './clean-up.ts';
import { repoFiles } from './repo-files.ts';

/** Gives `work` a fresh copy and deletes the copy afterwards. */
export async function withCopy<T>(root: string, work: (copy: string) => Promise<T>): Promise<T> {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'mutate-')));
  openFolders.add(copy);
  try {
    for (const file of repoFiles(root)) copyFile(root, copy, file);
    symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'));
    return await work(copy);
  } finally {
    deleteFolder(copy);
  }
}

export function copyFile(root: string, copy: string, file: string): void {
  mkdirSync(dirname(join(copy, file)), { recursive: true });
  copyFileSync(join(root, file), join(copy, file));
}
