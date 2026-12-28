/** The change a build made. */

/**
 * `tree` is git's fingerprint of every file. It stays the same when the commit is rebuilt elsewhere.
 * The commit itself lives in the run's `build` room.
 */
export type Patch = {
  base: string;
  commit: string;
  tree: string;
  patchId: string;
  worker: string;
  /** Files the change touches. Patches made before V1-110 do not have it. */
  filesChanged?: number;
};
