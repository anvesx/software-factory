/** One fact about a run. The run store writes it in the same transaction as the move it describes. */
import type { AnyState } from '../run-states/states.ts';

export type RunEvent = {
  runId: string;
  customerId: string;
  /** The run's version after this event. Readers drop any event older than one they have seen. */
  version: number;
  at: string;
  from: AnyState | null;
  to: AnyState;
  /** Who caused it: a person's email, or `factory`. */
  actor: string;
  note: string;
};
