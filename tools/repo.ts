/** Reads what the gates check: the repo's own files and the changes since main. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { SourceFile } from './gates/types.ts';

const GENERATED = new Set(['pnpm-lock.yaml']);

function git(...args: string[]): string[] {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
}

export function sourceFiles(): SourceFile[] {
  return git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
    .filter((path) => existsSync(path) && !GENERATED.has(path))
    .map((path) => ({ path, text: readFileSync(path, 'utf8') }));
}

export function changedSince(base: string): string[] {
  const start = execFileSync('git', ['merge-base', base, 'HEAD'], { encoding: 'utf8' }).trim();
  const edited = git('diff', '--name-only', '--no-renames', '-z', start);
  const added = git('ls-files', '-z', '--others', '--exclude-standard');
  return [...new Set([...edited, ...added])];
}

/** Reads the `paths:` line of a ticket, such as `paths: steps/06-plan, docs/plan.md`. */
export function ticketPaths(ticketId: string): string[] {
  const text = readFileSync(`tickets/${ticketId}.md`, 'utf8');
  const line = /^paths:\s*(.+)$/m.exec(text)?.[1];
  if (!line) throw new Error(`Ticket ${ticketId} has no paths line`);
  return line.split(',').map((path) => path.trim());
}
