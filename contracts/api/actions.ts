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
  /** Read what tickets cost and what agents were asked. Prompts hold customer code. */
  'see-usage',
  /** Stop or start all new factory work. */
  'stop-factory',
] as const;
export type Action = (typeof ACTIONS)[number];
