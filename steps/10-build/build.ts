/** Step 10: an agent edits the build room. Only a change that keeps the rules becomes HEAD. */
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { BuildRoom } from './build-room.ts';
import { readyBuild } from './build-room.ts';
import { liveNotes } from './notes.ts';
import { finishBuild, record } from './outcome.ts';
import { buildPrompt } from './prompt.ts';

type Deps = {
  agent: Agent;
  workers: readonly Worker[];
  sandbox: Sandbox;
  workDir: string;
  timeoutMs: number;
};
export function buildStep(deps: Deps): Step {
  return async (context) => {
    const build = await readyBuild(deps.workDir, context);
    if (context.ticket.type === 'test-backfill' && context.run.attempt === 1) {
      return record(context, build.room, build.before, build.visible.worker);
    }
    const worker = deps.workers[(context.run.attempt - 1) % deps.workers.length];
    if (!worker) throw new Error(`No worker for attempt ${context.run.attempt}`);
    await askBuilder(deps, context, build, worker);
    return finishBuild({ sandbox: deps.sandbox }, context, {
      ...build,
      worker,
      repo: context.repo,
      paths: build.plan.paths,
    });
  };
}

async function askBuilder(deps: Deps, context: StepContext, build: BuildRoom, worker: Worker) {
  const { ticket, evidence } = context;
  const feedback = await evidence.latest('feedback');
  const written = await evidence.all('steer-note');
  const ids = written.map(({ id }) => id);
  const words = written.map(({ text }) => text);
  const prompt = buildPrompt({
    ticket,
    plan: build.plan,
    tests: build.visible.files,
    feedback,
    notes: words,
  });
  if (ids.length > 0) await evidence.add('steer-read', { ids, worker });
  const notes = liveNotes(evidence, ids, worker);
  await deps.agent.ask({
    worker,
    prompt,
    cwd: build.room.files,
    mode: 'edit',
    timeoutMs: deps.timeoutMs,
    notes,
  });
}
