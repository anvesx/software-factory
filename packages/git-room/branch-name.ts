/** Asks git whether a name typed by a person can be a branch. */
import { git } from './git.ts';

/** Git keeps a branch in a file of the same name, and most disks stop at 255 bytes. */
const LONGEST = 244;

export async function isBranchName(name: string): Promise<boolean> {
  // Git would read a leading dash as an option.
  if (name.startsWith('-') || Buffer.byteLength(name) > LONGEST) return false;
  return git(['check-ref-format', `refs/heads/${name}`]).then(
    () => true,
    () => false,
  );
}
