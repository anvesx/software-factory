/** The sixteen states one ticket moves through, in order, and the five side exits. Names come from the memory map. */

export const RUN_STATES = [
  'received',
  'screened',
  'checked',
  'sized',
  'queued',
  'diagnosed',
  'planned',
  'specified',
  'approved',
  'building',
  'verifying',
  'pr-open',
  'in-review',
  'merging',
  'trial',
  'closed',
] as const;

export const SIDE_EXITS = ['needs-input', 'paused', 'pr-pending', 'failed', 'cancelled'] as const;

export type RunState = (typeof RUN_STATES)[number];
export type SideExit = (typeof SIDE_EXITS)[number];
export type AnyState = RunState | SideExit;

export function isRunState(value: string): value is RunState {
  return (RUN_STATES as readonly string[]).includes(value);
}

export function isFinal(state: AnyState): boolean {
  return state === 'closed' || state === 'failed' || state === 'cancelled';
}
