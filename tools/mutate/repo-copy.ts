/** A copy of the repo in a temp folder, so the checkout itself is never changed. */
import { execFileSync } from 'node:child_process';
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
    commitAll(copy);
    symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'));
    return await work(copy);
  } finally {
    deleteFolder(copy);
  }
}

/** Tested code may ask git which version it is, so the copy has one commit. */
function commitAll(copy: string): void {
  const author = ['-c', 'user.name=mutate', '-c', 'user.email=mutate@localhost.invalid'];
  const plain = ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false'];
  const git = (...args: string[]) => execFileSync('git', args, { cwd: copy, stdio: 'pipe' });
  git('init', '--quiet');
  git('add', '--all');
  git(...author, ...plain, 'commit', '--quiet', '--message', 'copy');
}

export function copyFile(root: string, copy: string, file: string): void {
  mkdirSync(dirname(join(copy, file)), { recursive: true });
  copyFileSync(join(root, file), join(copy, file));
}
