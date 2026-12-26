/** Sample run and app state for the run view tests. */
import type { RunDetail, StageView } from '#contracts/api/console.ts';
import type { AppState } from '../view.ts';

const IDS = [
  'intake',
  'spec',
  'plan',
  'gate-plan',
  'build',
  'verify',
  'review',
  'gate-merge',
  'merge',
  'watch',
] as const;

export const stages: StageView[] = IDS.map((id, i) => ({
  id,
  state: i < 4 ? 'done' : i === 4 ? 'active' : 'todo',
  tries: i <= 4 ? 1 : 0,
  startedAt: null,
  seconds: i <= 4 ? 120 : 0,
}));

export const run = (over: Partial<RunDetail> = {}): RunDetail => ({
  ...{ id: 'RUN-1', ticketId: 'FAC-1', title: 'Fix login', type: 'bug', repo: 'acme/web' },
  ...{ requester: 'ana@x.example', state: 'building', stage: 'build', status: 'working' },
  ...{ waitingFor: null, attempt: 1, version: 3, updatedAt: '2026-01-01T10:00:00Z' },
  ...{ stages, history: [], questions: [], plan: null, planHash: null, patchId: null },
  ...{ tests: [], checks: [], findings: [], pullRequest: null, diff: '' },
  ...over,
});

export const state = (over: Partial<AppState> = {}): AppState => ({
  ...{ screen: 'runs', signInAs: [], me: null, allowed: ['view'] },
  ...{ tickets: [], runs: [], selected: run(), problem: null },
  ...over,
});
