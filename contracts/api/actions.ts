/** Everything a person can do through the console. `features/access` says which role may do what. */

export const ACTIONS = [
  'view',
  'start',
  'answer',
  'send-back',
  'pause',
  'stop',
  'approve-plan',
  'approve-merge',
] as const;
export type Action = (typeof ACTIONS)[number];
