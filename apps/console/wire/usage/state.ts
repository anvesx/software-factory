/** What the Usage page holds between two paints. */
import type { RunCallsView, UsageDays, UsageView } from '#contracts/api/usage.ts';

/** A copy of the contract's list, because the browser can load nothing outside the console. */
export const PERIODS: readonly UsageDays[] = [7, 30, 90];

export type UsageState = {
  days: UsageDays;
  view: UsageView | null;
  failed: string | null;
  /** The run whose questions are shown, by its server id. */
  open: string | null;
  calls: RunCallsView['calls'] | null;
  callsFailed: string | null;
};

export const noUsageYet = (): UsageState => ({
  days: 7,
  view: null,
  failed: null,
  open: null,
  calls: null,
  callsFailed: null,
});
