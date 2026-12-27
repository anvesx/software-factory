/** Server answers for the wire's tests. Times are easy to read: every stage starts on the minute. */
import type { ConsoleStage, RunDetail, RunSummary, StageView } from '#contracts/api/console.ts';
import type { Stages } from '../words/types.ts';

const IDS = ['intake', 'spec', 'plan', 'gate-plan', 'build', 'verify', 'review', 'gate-merge'];
const ALL = [...IDS, 'merge', 'watch'];

export const stages: Stages = Object.fromEntries(
  ALL.map((id, i) => {
    const gate = id.startsWith('gate') ? ({ kind: 'gate' } as const) : {};
    const quiet = 'kind' in gate || id === 'watch';
    return [
      id,
      { id, i, name: id, typ: quiet ? 0 : 60, agents: quiet ? [] : [`${id} agent`], ...gate },
    ];
  }),
);

export function seconds(minute: number): number {
  return Date.parse(at(minute)) / 1000;
}

export function at(minute: number): string {
  return new Date(Date.UTC(2026, 0, 1, 9, minute)).toISOString();
}

/** A run whose stages before `stage` are done, one minute each. */
export function detail(over: Partial<RunDetail> = {}): RunDetail {
  const base = summary(over);
  const now = ALL.indexOf(base.stage);
  return {
    ...base,
    ...{ stages: ALL.map((id, i) => stageView(id, i, now)), history: [], questions: [] },
    ...{ plan: null, planHash: null, background: null, patchId: null, pullRequest: null },
    ...{ tests: [], checks: [], findings: [], notes: [], diff: '' },
    ...over,
  };
}

export function summary(over: Partial<RunSummary> = {}): RunSummary {
  return {
    ...{ id: 'aaaa11112222', ticketId: 'V1-900', title: 'Add a wave', type: 'small-feature' },
    ...{ repo: 'greeter', requester: 'owner@factory.local', state: 'planned', stage: 'plan' },
    ...{ status: 'working', waitingFor: null, attempt: 1, version: 4, updatedAt: at(2) },
    ...over,
  };
}

function stageView(id: string, i: number, now: number): StageView {
  return {
    id: id as ConsoleStage,
    state: stateAt(i, now),
    tries: i <= now ? 1 : 0,
    startedAt: i <= now ? at(i) : null,
    seconds: i <= now ? 60 : 0,
  };
}

function stateAt(i: number, now: number): StageView['state'] {
  if (i < now) return 'done';
  return i === now ? 'active' : 'todo';
}
