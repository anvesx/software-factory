/** Takes only the commit into a new room, asks every question there and signs the answer. */
import type { EvidenceKind, EvidenceLog, EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { Signer } from '#contracts/ports/guards/signer.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { freshRunRoom, openRunRoom, setUpRoom } from '#packages/run-rooms/run-rooms.ts';
import type { Answer, Subject } from './answers.ts';
import { rules, unchanged } from './git-questions.ts';
import { hiddenTests } from './hidden-tests.ts';
import { fullCheck, traps, visibleTests } from './test-questions.ts';

/** The order matters: nothing runs until the rules hold and the runner has proved itself. */
const GROUPS = [rules, traps, fullCheck, visibleTests, hiddenTests, unchanged];

type Deps = { sandbox: Sandbox; signer: Signer; workDir: string };

async function need<K extends EvidenceKind>(log: EvidenceLog, kind: K): Promise<EvidenceMap[K]> {
  const found = await log.latest(kind);
  if (!found) throw new Error(`Verifying needs a ${kind} record`);
  return found;
}

async function subjectOf(deps: Deps, context: StepContext): Promise<Subject> {
  const { run, ticket, repo, evidence } = context;
  const patch = await need(evidence, 'patch');
  const plan = await need(evidence, 'plan');
  const visible = await need(evidence, 'visible-tests');
  const hidden = await need(evidence, 'hidden-tests');
  const place = { workDir: deps.workDir, runId: run.id, remoteUrl: repo.remoteUrl };
  const build = await openRunRoom({ ...place, name: 'build' });
  const room = await freshRunRoom({ ...place, name: 'verify' });
  await room.take(build, patch.commit);
  await room.checkout(patch.commit);
  await setUpRoom(deps.sandbox, repo, room);
  const backfill = ticket.type === 'test-backfill';
  return { sandbox: deps.sandbox, repo, room, patch, plan, visible, hidden, backfill };
}

/** Stops after the first group with a failure. */
async function ask(subject: Subject): Promise<Answer[]> {
  const answers: Answer[] = [];
  for (const group of GROUPS) {
    const found = await group(subject);
    answers.push(...found);
    if (found.some((each) => !each.passed)) break;
  }
  return answers;
}

export function verifyStep(deps: Deps): Step {
  return async (context) => {
    const { run, evidence } = context;
    const subject = await subjectOf(deps, context);
    const answers = await ask(subject);
    const failed = answers.filter((each) => !each.passed);
    const passed = failed.length === 0;
    const { base, tree } = subject.patch;
    await evidence.add(
      'checks',
      answers.map(({ problem: _, ...check }) => check),
    );
    await evidence.add(
      'verify-result',
      await deps.signer.sign({ runId: run.id, base, tree, passed }),
    );
    if (passed) return { kind: 'done', note: `All ${answers.length} checks passed` };
    const problems = [...new Set(failed.map((each) => each.problem))];
    await evidence.add('feedback', { from: 'verify', problems });
    return { kind: 'failed', reason: problems.join('; '), sendBackTo: 'building' };
  };
}
