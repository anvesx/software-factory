/** Makes throwaway folders and git remotes for tests. */
import { mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { git } from '#packages/git-room/git.ts';
import { GitRoom } from '#packages/git-room/room.ts';

/** A bare repo whose branch holds the given files. */
export async function makeRemote(
  files: Record<string, string>,
  options?: { parentBranch?: string },
) {
  const parentBranch = options?.parentBranch ?? 'main';
  const url = path.join(await tempDir(), 'remote.git');
  await git(['init', '-q', '--bare', '-b', parentBranch, url]);
  const home = await tempDir();
  const room = await GitRoom.open(home, url);
  await room.write(Object.entries(files).map(([name, content]) => ({ path: name, content })));
  const commit = await room.commit('Start');
  await git([
    '--git-dir',
    path.join(home, 'git'),
    'push',
    '-q',
    url,
    `${commit}:refs/heads/${parentBranch}`,
  ]);
  return { url, commit };
}

export async function tempDir(): Promise<string> {
  return realpath(await mkdtemp(path.join(tmpdir(), 'factory-test-')));
}
