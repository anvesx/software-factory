/** Works out where a run stands, and one row per stage, from what the server said. */
import type { RunStatus, StageView } from '#contracts/api/console.ts';
import type { ConsoleRun, Past, RunState, StageInfo, Stages } from '../../words/types.ts';

const STATUS = {
  ...{ working: 'working', waiting: 'waiting', paused: 'paused' },
  ...{ done: 'watch', failed: 'stopped', stopped: 'stopped' },
} as const satisfies Record<RunStatus, RunState['status']>;

/** Where a run is, in the words `app.js` uses. `now` is in seconds. Replaces `Logic.runState`. */
export function stateOf(run: ConsoleRun, now: number, stages: Stages): RunState {
  const stage = stages[run.summary.stage];
  if (!stage) throw new Error(`The console has no stage called ${run.summary.stage}`);
  const view = run.detail?.stages.find((one) => one.id === stage.id);
  const status = STATUS[run.summary.status];
  const start = offset(run, view?.startedAt ?? run.summary.updatedAt);
  const ticking = status === 'working' || status === 'waiting';
  const elapsed = ticking ? Math.max(0, now - run.start - start) : (view?.seconds ?? 0);
  const later = Object.values(stages).filter((one) => one.i > stage.i);
  const hist = pastOf(run, stage, stages);
  return {
    ...{ i: stage.i, seg: { stage: stage.id, dur: stage.typ }, stage: stage.id, start, elapsed },
    remaining: later.reduce((sum, one) => sum + one.typ, Math.max(0, stage.typ - elapsed)),
    ...{ status, hist, attempt: Math.max(1, view?.tries ?? 1) },
    agents: status === 'working' && stage.agents.length > 0 ? 1 : 0,
    sentBack: hist.at(-1)?.result === 'fail',
  };
}

/** Stages the run has been in and left. One that comes after the current stage sent the run back. */
function pastOf(run: ConsoleRun, now: StageInfo, stages: Stages): Past[] {
  const left = (view: StageView) => view.tries > 0 && view.id !== now.id;
  return (run.detail?.stages ?? []).filter(left).flatMap((view) => {
    const stage = stages[view.id];
    if (!stage) return [];
    const result = stage.i > now.i ? 'fail' : 'ok';
    const start = offset(run, view.startedAt ?? run.summary.updatedAt);
    return [{ i: stage.i, stage: view.id, start, dur: view.seconds, result }];
  });
}

function offset(run: ConsoleRun, time: string): number {
  return Math.max(0, Date.parse(time) / 1000 - run.start);
}

/** One row per stage for the tiles. Replaces `Logic.stageView`. */
export function stageRows(run: ConsoleRun, now: RunState, stages: Stages) {
  return Object.values(stages).map(({ id, typ }) => {
    if (id === now.stage) {
      return { id, state: 'active', time: now.elapsed, failed: false, tries: now.attempt };
    }
    const past = now.hist.find((one) => one.stage === id);
    if (!past) return { id, state: 'todo', time: typ, failed: false, tries: 0 };
    const tries = run.detail?.stages.find((one) => one.id === id)?.tries ?? 1;
    return { id, state: 'done', time: past.dur, failed: past.result === 'fail', tries };
  });
}
