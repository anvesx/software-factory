/** Names a change by its content, and moves it onto a newer main. */
import { createHash } from 'node:crypto';
import type { GitRoom } from './room.ts';

/** The same change gets the same id even when other lines moved it up or down the file. */
export async function patchId(room: GitRoom, base: string, commit: string): Promise<string> {
  const diff = await room.git('diff', '--binary', '--no-renames', '--no-ext-diff', base, commit);
  const lines = diff.split('\n').filter((line) => !/^(@@|index )/.test(line));
  return createHash('sha256').update(lines.join('\n')).digest('hex');
}

/** Puts the change on top of `newBase` as one commit. Null means the two edits clash. */
export async function replay(
  room: GitRoom,
  change: { base: string; commit: string },
  newBase: string,
): Promise<string | null> {
  const { base, commit } = change;
  const flags = ['--write-tree', '--no-messages', `--merge-base=${base}`];
  const tree = await room.git('merge-tree', ...flags, newBase, commit).catch(nullOnClash);
  if (tree === null) return null;
  const message = await room.git('log', '-1', '--format=%B', commit);
  const made = await room.git('commit-tree', tree.trim(), '-p', newBase, '-m', message.trim());
  return made.trim();
}

/** Git answers 1 for a clash. Any other code is a real fault and must not look like one. */
function nullOnClash(error: { code?: unknown }): null {
  if (error.code === 1) return null;
  throw error;
}
