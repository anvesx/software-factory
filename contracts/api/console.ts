/** What the console receives from the API. The console shows ten stages; the factory has sixteen states. */

import type { CheckResult, Plan } from '../handoff/evidence.ts';
import type { WaitingFor } from '../handoff/run.ts';
import type { AnyState } from '../run-states/states.ts';
import type { Action } from './actions.ts';

export const CONSOLE_STAGES = [
  'intake',
  'spec',
  'plan',
  'gate-plan',
  'build',
  'verify',
  'review',
  'gate-merge',
  'merge',
  'watch',
] as const;
export type ConsoleStage = (typeof CONSOLE_STAGES)[number];

export const ROLES = ['viewer', 'requester', 'approver', 'owner', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export type RunStatus = 'working' | 'waiting' | 'paused' | 'done' | 'failed' | 'stopped';

export type StageView = {
  id: ConsoleStage;
  state: 'todo' | 'active' | 'done';
  /** How often the run entered this stage. */
  tries: number;
  startedAt: string | null;
  seconds: number;
};

export type RunSummary = {
  id: string;
  ticketId: string;
  title: string;
  type: string;
  repo: string;
  requester: string;
  state: AnyState;
  stage: ConsoleStage;
  status: RunStatus;
  waitingFor: WaitingFor;
  attempt: number;
  version: number;
  updatedAt: string;
};

export type RunDetail = RunSummary & {
  stages: StageView[];
  history: { at: string; actor: string; stage: ConsoleStage; note: string }[];
  questions: string[];
  plan: Plan | null;
  /** Why the plan is what it is: the goal and the cause the factory found. */
  background: { goal: string; outOfScope: string[]; cause: string } | null;
  /** An approval sends back this hash, so nobody approves a plan they were not shown. */
  planHash: string | null;
  patchId: string | null;
  tests: { path: string; content: string; set: 'visible' | 'hidden' }[];
  checks: CheckResult[];
  findings: string[];
  notes: { at: string; author: string; text: string; read: boolean }[];
  pullRequest: { number: number; url: string } | null;
  diff: string;
};

export type Me = { id: string; email: string; name: string; role: Role };

/** GET /api/session. `waiting` is the email of a person who signed in but has no role yet. */
export type SessionView = {
  me: Me | null;
  waiting: string | null;
  allowed: Action[];
  signInAs: string[];
};
/** Every refused request answers with this and a 4xx status. */
export type ApiError = { error: string };
