/** Runs the full check up to three times because one failure may be flaky. */
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';

/** Null once one try passes, else what the last try printed. */
export async function stillFailing(
  sandbox: Sandbox,
  room: string,
  check: string[],
): Promise<string | null> {
  let output = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await runInRoom(sandbox, room, check);
    if (result.exitCode === 0) return null;
    output = result.output;
  }
  return output.slice(-500);
}
