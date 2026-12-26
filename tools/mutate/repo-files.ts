/** The files of the repo: tracked ones and new ones, never ignored ones. */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Paths from the top of the repo. */
export function repoFiles(root: string): string[] {
  const args = ['ls-files', '-co', '--exclude-standard', '-z'];
  const list = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  // A file deleted but not yet committed is still listed.
  return list.split('\0').filter((file) => file !== '' && existsSync(join(root, file)));
}

export function testsIn(root: string, folder: string): string[] {
  const isTest = (file: string) => dirname(file) === folder && /\.test\.[jt]s$/.test(file);
  return repoFiles(root).filter(isTest);
}
