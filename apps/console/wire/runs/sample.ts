import type { ConsoleStage, RunDetail, RunSummary, StageView } from '#contracts/api/console.ts';
import type { Stages } from '../words/types.ts';

/** Server answers for the wire's tests. Times are easy to read: every stage starts on the minute. */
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

export const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 9, minute)).toISOString();
export const seconds = (minute: number) => Date.parse(at(minute)) / 1000;

export function summary(over: Partial<RunSummary> = {}): RunSummary {
  return {
    ...{ id: 'aaaa11112222', ticketId: 'V1-900', title: 'Add a wave', type: 'small-feature' },
    ...{ repo: 'greeter', requester: 'owner@factory.local', state: 'planned', stage: 'plan' },
    ...{ status: 'working', waitingFor: null, attempt: 1, version: 4, updatedAt: at(2) },
    ...over,
  };
}

/** A run whose stages before `stage` are done, one minute each. */
export function detail(over: Partial<RunDetail> = {}): RunDetail {
  const base = summary(over);
  const now = ALL.indexOf(base.stage);
  const view = (id: string, i: number): StageView => ({
    id: id as ConsoleStage,
    state: i < now ? 'done' : i === now ? 'active' : 'todo',
    tries: i <= now ? 1 : 0,
    startedAt: i <= now ? at(i) : null,
    seconds: i <= now ? 60 : 0,
  });
  return {
    ...base,
    ...{ stages: ALL.map(view), history: [], questions: [], plan: null, planHash: null },
    ...{
      background: null,
      patchId: null,
      tests: [],
      checks: [],
      findings: [],
      notes: [],
      pullRequest: null,
      diff: '',
    },
    ...over,
  };
}
