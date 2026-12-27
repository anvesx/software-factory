/** Everything a person can do through the console. `features/access` says which role may do what. */

export const ACTIONS = [
  'view',
  'start',
  'answer',
  'send-back',
  'pause',
  'stop',
  'steer',
  'approve-plan',
  'approve-merge',
  /** Connect one's own Pulse project and GitHub repo. */
  'connect',
  /** Let people in, change roles, and set up the GitHub App. */
  'manage-users',
] as const;
export type Action = (typeof ACTIONS)[number];
