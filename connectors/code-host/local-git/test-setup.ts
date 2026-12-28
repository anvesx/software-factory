/** A remote with one pushed branch, and the host under test. */
import path from 'node:path';
import { GitRoom } from '#packages/git-room/room.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { localCodeHost } from './code-host.ts';

export const request = { branch: 'feature', title: 'Add a file', body: 'Why' };

export async function setup() {
  const remote = await makeRemote({ 'a.txt': 'one\n' });
  const remotePath = remote.url;
  const host = localCodeHost({
    remotePath,
    pullsDir: path.join(await tempDir(), 'pulls'),
    parentBranch: 'main',
  });
  const room = await GitRoom.open(await tempDir(), host.remoteUrl);
  await room.checkout(remote.commit);
  const push = async (name: string, branch = 'feature') => {
    await room.write([{ path: name, content: name }]);
    const commit = await room.commit(name);
    await room.git('push', '-q', host.remoteUrl, `${commit}:refs/heads/${branch}`);
    return commit;
  };
  const head = await push('b.txt');
  return { host, room, remotePath, push, head, start: remote.commit };
}
