/** Time left on the running stage: history's median if the server has one, else the catalog's. */
import type { TraceView } from '#contracts/api/trace.ts';
import { mmss, secondsOf } from './headline.ts';
import { STAGES } from './stages.ts';

export type Progress = { text: string; value: number };

/** Null when no agent time can be measured: a person's turn, watching, paused or finished. */
export function progress(view: TraceView, elapsed = 0): Progress | null {
  const stage = view.stages.find((one) => one.id === view.current);
  if (view.status !== 'working' || !stage || !STAGES[stage.id].typical) return null;
  const median = view.estimate?.typicalSeconds;
  const typical = median || STAGES[stage.id].typical;
  const spent = Math.max(secondsOf(view, stage, elapsed), 0);
  const value = Math.min((spent / typical) * 100, 95);
  if (spent >= typical) return { text: `over by ${mmss(spent - typical)}`, value };
  return { text: `${median ? '' : 'about '}${mmss(Math.ceil(typical - spent))} left`, value };
}
