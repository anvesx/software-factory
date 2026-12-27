/** Proves the start is healthy, then opens the build room: the base commit plus the visible tests. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Step, StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { approvedPlan } from '#packages/proofs/proofs.ts';
import { freshRunRoom, openRunRoom, setUpRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';
import { stillFailing } from './check-main.ts';
import { isReady } from './is-ready.ts';

type Deps = { signer: Signer; sandbox: Sandbox; workDir: string };
type Start = { diagnosis: EvidenceMap['diagnosis']; tests: EvidenceMap['visible-tests'] };
type Place = { workDir: string; runId: string; name: 'build'; remoteUrl: string };

export function beginStep(deps: Deps): Step {
  return async (context) => {
    const start = await requiredStart(deps, context);
    const { run, repo } = context;
    const place = {
      workDir: deps.workDir,
      runId: run.id,
      name: 'build' as const,
      remoteUrl: repo.remoteUrl,
    };
    if (await isReady(await openRunRoom(place), start.diagnosis.base, start.tests.files)) {
      return { kind: 'done', note: 'Build room already prepared' };
    }
    return prepareRoom(deps, repo, place, start);
  };
}

async function requiredStart(deps: Deps, { run, evidence }: StepContext): Promise<Start> {
  if (!(await approvedPlan({ runId: run.id, evidence, signer: deps.signer }))) {
    throw new Error('09-begin needs a valid plan-approval');
  }
  const diagnosis = await evidence.latest('diagnosis');
  if (!diagnosis) throw new Error('09-begin needs diagnosis');
  const tests = await evidence.latest('visible-tests');
  if (!tests) throw new Error('09-begin needs visible-tests');
  return { diagnosis, tests };
}

async function prepareRoom(
  deps: Deps,
  repo: RepoProfile,
  place: Place,
  start: Start,
): Promise<StepResult> {
  const room = await freshRunRoom(place);
  await room.checkout(start.diagnosis.base);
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
  await startBuild(room, start.diagnosis.base, start.tests.files);
  return { kind: 'done', note: 'Build room prepared' };
}
