/** Usage answers for the tests, and a page to install the screen on. */
import type { RunCallsView, UsageView } from '#contracts/api/usage.ts';
import type { Cost } from '#contracts/ports/accounts/usage.ts';
import { stages } from '../../runs/sample.ts';
import { unguard } from '../../sign-in/guard.ts';
import type { UsageState } from '../state.ts';
import { noUsageYet } from '../state.ts';
import { usageScreen } from '../views/screen.ts';

/** The screen as a person reads it, with the marks against wording rules taken out. */
export const shown = (over: Partial<UsageState> = {}) =>
  unguard(usageScreen({ ...noUsageYet(), view: usage(), ...over }, stages));

export const usage = (over: Partial<UsageView> = {}): UsageView => ({
  ...{ days: 7, started: 4, solved: 3, notSolved: 1, successRate: 0.75 },
  ...{ microsPerSolved: 1_500_000, total: spent(), machineMicrosPerMonth: 40_000_000 },
  ...{ models: [{ ...spent(), model: 'gemini-pro' }], runs: [run()] },
  stages: [{ ...spent(), stage: 'building' }],
  ...over,
});

export const run = (over: Partial<UsageView['runs'][number]> = {}) => ({
  ...spent(),
  ...{ runId: 'r1', ticketId: 'T-1', repo: 'greetings', state: 'closed' as const },
  ...{ startedAt: '2026-01-01T09:00:00Z', endedAt: '2026-01-01T09:03:05Z' },
  ...{ filesExpected: 4, filesChanged: 6, attempts: 2, models: ['gemini-pro'] },
  ...over,
});

export const spent = (over: Partial<Cost> = {}): Cost => ({
  ...{ micros: 2_500_000, estimatedMicros: 0, inputTokens: 12_345, outputTokens: 678 },
  ...{ callsWithoutTokens: 0 },
  ...over,
});

export const call = (
  over: Partial<RunCallsView['calls'][number]> = {},
): RunCallsView['calls'][number] => ({
  ...spent({ micros: 800 }),
  ...{ id: 'c1', stage: 'building', worker: 'gemini-pro', models: ['gemini-pro'] },
  ...{ prompt: 'Do the work.', at: '2026-01-01T09:01:00Z', tookMs: 4200, failed: null },
  ...over,
});
