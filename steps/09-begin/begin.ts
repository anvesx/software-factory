/** Proves the start is healthy, then opens the build room: the base commit plus the visible tests. */
import type { Step } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { approvedPlan } from '#packages/proofs/proofs.ts';
import { freshRunRoom, openRunRoom, setUpRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';
import { isReady } from './is-ready.ts';

type Deps = { signer: Signer; sandbox: Sandbox; workDir: string };

/** Null once one try passes, else what the last try printed. One failure may be a flaky test. */
async function stillFailing(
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

export function beginStep(deps: Deps): Step {
  return async ({ run, repo, evidence }) => {
    if (!(await approvedPlan({ runId: run.id, evidence, signer: deps.signer }))) {
      throw new Error('09-begin needs a valid plan-approval');
    }
    const diagnosis = await evidence.latest('diagnosis');
    if (!diagnosis) throw new Error('09-begin needs diagnosis');
    const tests = await evidence.latest('visible-tests');
    if (!tests) throw new Error('09-begin needs visible-tests');

    const place = {
      workDir: deps.workDir,
      runId: run.id,
      name: 'build' as const,
      remoteUrl: repo.remoteUrl,
    };
    if (await isReady(await openRunRoom(place), diagnosis.base, tests.files)) {
      return { kind: 'done', note: 'Build room already prepared' };
    }

    const room = await freshRunRoom(place);
    await room.checkout(diagnosis.base);
    try {
      await setUpRoom(deps.sandbox, repo, room);
    } catch (e) {
      // Only a failed setup is for a person to fix. A broken sandbox must stay loud.
      if (!(e instanceof Error && e.message.startsWith(`Setup of ${repo.name} failed`))) throw e;
      return { kind: 'needs-access', what: e.message };
    }

    const output = await stillFailing(deps.sandbox, room.files, repo.fullCheck);
    if (output !== null) {
      const command = repo.fullCheck.join(' ');
      return {
        kind: 'needs-access',
        what: `Main is broken before our change: ${command} failed three times.\n${output}`,
      };
    }

    await startBuild(room, diagnosis.base, tests.files);
    return { kind: 'done', note: 'Build room prepared' };
  };
}
