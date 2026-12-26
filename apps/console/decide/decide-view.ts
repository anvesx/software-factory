/** The decision panel: what the selected run is waiting for a person to do. */
import type { View } from '../view.ts';
import { mergeGate } from './merge-gate.ts';
import { planGate } from './plan-gate.ts';
import { questionsGate } from './questions-gate.ts';

export const decideView: View = (state) => {
  const run = state.selected;
  if (!run) return '';
  if (run.waitingFor === 'plan-approval') return planGate(state, run);
  if (run.waitingFor === 'merge-approval') return mergeGate(state, run);
  if (run.state === 'needs-input') return questionsGate(state, run);
  return '';
};
