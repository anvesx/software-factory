/** Reads what the gates check: the repo's own files and the changes since main. */
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { SourceFile } from './gates/types.ts';

const GENERATED = new Set(['pnpm-lock.yaml']);
const SKIPPED = new Set([
  'node_modules',
  '.git',
  '.factory',
  '.DS_Store',
  '.next',
  'next-env.d.ts',
]);

/** Walks the folder, not git's index: a run's room has no git data beside its files. */
export function sourceFiles(): SourceFile[] {
  return globSync('**/*', { withFileTypes: true, exclude: (entry) => SKIPPED.has(entry.name) })
    .filter((entry) => entry.isFile() && !GENERATED.has(entry.name))
    .map((entry) => path.relative('.', path.join(entry.parentPath, entry.name)))
    .map((file) => ({ path: file, text: readFileSync(file, 'utf8') }));
}

export function changedSince(base: string): string[] {
  const start = execFileSync('git', ['merge-base', base, 'HEAD'], { encoding: 'utf8' }).trim();
  const edited = git('diff', '--name-only', '--no-renames', '-z', start);
  const added = git('ls-files', '-z', '--others', '--exclude-standard');
  return [...new Set([...edited, ...added])];
}

function git(...args: string[]): string[] {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
}

/** Reads the `paths:` line of a ticket, such as `paths: steps/06-plan, docs/plan.md`. */
export function ticketPaths(ticketId: string): string[] {
  const [file] = globSync(`tickets/**/${ticketId}.md`);
  if (!file) throw new Error(`There is no ticket ${ticketId}`);
  const text = readFileSync(file, 'utf8');
  const line = /^paths:\s*(.+)$/m.exec(text)?.[1];
  if (!line) throw new Error(`Ticket ${ticketId} has no paths line`);
  return line.split(',').map((path) => path.trim());
}
