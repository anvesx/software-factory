/** The buttons on the Usage page. */
import type { Handler } from '../page.ts';
import type { UsageReads } from './reads.ts';
import type { UsageState } from './state.ts';
import { PERIODS } from './state.ts';

export function usageActions(state: UsageState, reads: UsageReads): Record<string, Handler> {
  return {
    udays: (arg) => {
      const days = PERIODS.find((one) => String(one) === arg);
      if (days === undefined || days === state.days) return;
      Object.assign(state, { days, view: null, open: null, calls: null });
      void reads.load();
    },
    urun: (id) => {
      state.open = state.open === id ? null : id;
      if (state.open) void reads.loadCalls(id);
    },
    uretry: () => void reads.load(),
    uagain: () => {
      if (state.open) void reads.loadCalls(state.open);
    },
  };
}
