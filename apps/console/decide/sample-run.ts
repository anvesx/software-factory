/** Test data: a signed-in approver looking at one run that waits for them. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { AppState } from '../view.ts';

export function stateWith(run: Partial<RunDetail>, more: Partial<AppState> = {}): AppState {
  const selected: RunDetail = {
    ...{ id: 'run-1', ticketId: 'T-1', title: 'Add search', type: 'small-feature', repo: 'r' },
    ...{ requester: 'asha@x.example', state: 'planned', stage: 'plan', status: 'waiting' },
    ...{ waitingFor: 'plan-approval', attempt: 1, version: 1, updatedAt: '2026-01-01' },
    ...{ stages: [], history: [], questions: [], patchId: null, planHash: 'hash-abc' },
    plan: { summary: 'Add a search box', steps: ['Write it'], paths: ['src/search'] },
    ...{ tests: [], checks: [], findings: [], pullRequest: null, diff: '' },
    ...run,
  };
  return {
    ...{ screen: 'runs', signInAs: [], tickets: [], runs: [], selected, problem: null },
    me: { email: 'ben@x.example', name: 'Ben', role: 'owner' },
    allowed: ['view', 'approve-plan', 'approve-merge', 'send-back', 'answer'],
    ...more,
  };
}
