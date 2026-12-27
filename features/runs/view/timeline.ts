/** Reads a run's events as a walk through the console's stages. */
import type { ConsoleStage, StageView } from '#contracts/api/console.ts';
import { CONSOLE_STAGES } from '#contracts/api/console.ts';
import type { RunEvent } from '#contracts/events/run-event.ts';
import { isRunState } from '#contracts/run-states/states.ts';
import { STAGE_OF } from './stages.ts';

export type Moment = RunEvent & { stage: ConsoleStage };

export function withStages(events: RunEvent[]): Moment[] {
  let stage: ConsoleStage = 'intake';
  return events.map((event) => {
    const { from, to } = event;
    // A side exit, and the way back from it, stay in the stage the run left.
    if (isRunState(to) && (from === null || isRunState(from))) {
      // In review, a save that stays put is the run starting to wait for the merge approval.
      stage = from === 'in-review' && to === 'in-review' ? 'gate-merge' : STAGE_OF[to];
    }
    return { ...event, stage };
  });
}

export function stageViews(moments: Moment[]): StageView[] {
  const last = moments.at(-1);
  const current = CONSOLE_STAGES.indexOf(last?.stage ?? 'intake');
  const tries = triesPerStage(moments);
  return CONSOLE_STAGES.map((id, index) => ({
    id,
    state: stageState(last?.to === 'closed' || index < current, index === current),
    tries: tries.get(id) ?? 0,
    startedAt: moments.find((moment) => moment.stage === id)?.at ?? null,
    seconds: secondsIn(id, moments),
  }));
}

/** A try is an entry into one of the stage's states. The most entered state gives the count. */
function triesPerStage(moments: Moment[]): Map<ConsoleStage, number> {
  const entries = new Map<string, number>();
  const tries = new Map<ConsoleStage, number>();
  let last = '';
  for (const { stage, to } of moments) {
    const key = `${stage} ${to}`;
    if (!isRunState(to) || key === last) continue;
    last = key;
    const count = (entries.get(key) ?? 0) + 1;
    entries.set(key, count);
    tries.set(stage, Math.max(count, tries.get(stage) ?? 0));
  }
  return tries;
}

function stageState(done: boolean, current: boolean): StageView['state'] {
  if (done) return 'done';
  return current ? 'active' : 'todo';
}

/** Time runs from one event to the next, so the newest event's stage counts only up to it. */
function secondsIn(stage: ConsoleStage, moments: Moment[]): number {
  let ms = 0;
  moments.forEach((moment, i) => {
    const next = moments[i + 1];
    if (moment.stage === stage && next) ms += Date.parse(next.at) - Date.parse(moment.at);
  });
  return Math.round(ms / 1000);
}
