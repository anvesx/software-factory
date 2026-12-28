/** What the Usage page receives. Only admins may ask. Money is in micros: millionths of a US dollar. */
import type { AgentCallUsage, Cost, RunUsage } from '../ports/accounts/usage.ts';
import type { Stage } from '../ports/work/agent-calls.ts';

/** The last so many days, up to now. */
export const USAGE_DAYS = [7, 30, 90] as const;
export type UsageDays = (typeof USAGE_DAYS)[number];

/** JSON has no dates, so they arrive as ISO text. */
type Sent<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K];
};

/** GET /api/usage?days=30 */
export type UsageView = {
  days: UsageDays;
  started: number;
  solved: number;
  /** Runs that ended without being solved. Runs that go on count in neither. */
  notSolved: number;
  /** Solved out of ended, from 0 to 1. Null when no run has ended. */
  successRate: number | null;
  /** All the cost of the period's runs over the solved ones. Null when none was solved. */
  microsPerSolved: number | null;
  /** Every Gemini call of the period, also those that belong to no run. */
  total: Cost;
  /** What the owner says the machine costs in a month. Null when the owner has not said. */
  machineMicrosPerMonth: number | null;
  models: (Cost & { model: string })[];
  stages: (Cost & { stage: Stage | null })[];
  runs: Sent<RunUsage>[];
};

/** GET /api/usage/runs/:id */
export type RunCallsView = { calls: Sent<AgentCallUsage>[] };
