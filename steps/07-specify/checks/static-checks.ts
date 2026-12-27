/** Refuses new tests the repo's full check would reject later, when nobody may edit them. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';
import type { Bench } from './checks.ts';
import { tail } from './results.ts';

export async function checkStatic(bench: Bench, files: TestFile[]): Promise<void> {
  const { root, ticket, repo, sandbox } = bench;
  const accept = async (check: string, command: string[]) => {
    const { exitCode, output } = await runInRoom(sandbox, root, command);
    if (exitCode !== 0) throw new Error(`The ${check} check failed:\n${tail(output)}`);
  };
  await accept('lint', [...repo.lintFiles, ...files.map((file) => file.path)]);
  // A small feature's test may name what does not exist yet, so its types cannot be checked.
  if (ticket.type !== 'small-feature') await accept('type', repo.typeCheck);
}
