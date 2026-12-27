/** Step 10: an agent edits the build room. Only a change that keeps the rules becomes HEAD. */
import type { Step } from '#contracts/handoff/step.ts';
import type { Agent, Worker } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';
import { commitAside, problemsIn } from './commit.ts';
import { liveNotes } from './notes.ts';
import { record, undo } from './outcome.ts';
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
    const { run, ticket, repo, evidence } = context;
    const plan = await evidence.latest('plan');
    const visible = await evidence.latest('visible-tests');
    if (!plan || !visible) throw new Error('Build needs the plan and visible-tests evidence');
    const place = { workDir: deps.workDir, runId: run.id, remoteUrl: repo.remoteUrl };
    const room = await openRunRoom({ ...place, name: 'build' });
    const before = await room.commitOf('HEAD');
    // A crashed earlier try may have left edits behind.
    await room.checkout(before);

    if (ticket.type === 'test-backfill' && run.attempt === 1) {
      return record(context, room, before, visible.worker);
    }
    const worker = deps.workers[(run.attempt - 1) % deps.workers.length];
    if (!worker) throw new Error(`No worker for attempt ${run.attempt}`);
    const feedback = await evidence.latest('feedback');
    const written = await evidence.all('steer-note');
    const ids = written.map(({ id }) => id);
    const words = written.map(({ text }) => text);
    const prompt = buildPrompt({ ticket, plan, tests: visible.files, feedback, notes: words });
    if (ids.length > 0) await evidence.add('steer-read', { ids, worker });
    const { timeoutMs } = deps;
    const notes = liveNotes(evidence, ids, worker);
    await deps.agent.ask({ worker, prompt, cwd: room.files, mode: 'edit', timeoutMs, notes });

    if (!(await room.git('status', '--porcelain'))) {
      const earlier = await evidence.latest('patch');
      if (!earlier) return undo(context, room, before, ['The agent changed no file']);
      await evidence.add('patch', earlier);
      return { kind: 'done', note: 'No new edit: the earlier patch stands' };
    }
    const commit = await commitAside(deps.sandbox, repo, room, before);
    const problems = await problemsIn(room, commit, {
      paths: plan.paths,
      tests: visible.files,
      protectedPaths: repo.protectedPaths,
    });
    if (problems.length > 0) return undo(context, room, before, problems);
    await room.checkout(commit);
    return record(context, room, commit, worker);
  };
}
