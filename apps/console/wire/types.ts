import type { Me, RunDetail, RunSummary } from '#contracts/api/console.ts';

/** The shapes the console's own scripts (`app.js`, `logic.js`) read. Only what the wire touches. */
export type Line = {
  t: number;
  seg: number;
  stage: string;
  agent: string;
  kind: 'think' | 'read' | 'edit' | 'run' | 'pass' | 'fail' | 'note' | 'you';
  text: string;
  x?: 1;
};

export type StageInfo = {
  id: string;
  i: number;
  name: string;
  kind?: 'gate';
  typ: number;
  agents: string[];
  does?: string;
  done?: string;
};
export type Stages = Record<string, StageInfo>;

export type ConsoleRun = {
  /** What the page shows and selects by: the ticket id, made unique when a ticket ran twice. */
  id: string;
  /** What the server calls the run. */
  serverId: string;
  title: string;
  type: string;
  repo: string;
  who: string;
  pr: number | string;
  start: number;
  plan: string[];
  /** Words the design fills into its sentences. */
  vars: Record<'symptom' | 'branch' | 'file' | 'file2' | 'testfile' | 'fn' | 'helper', string>;
  script: { stage: string }[];
  extra: Line[];
  stopped: boolean;
  taken: false;
  summary: RunSummary;
  detail: RunDetail | null;
};

export type Past = { i: number; stage: string; start: number; dur: number; result: 'ok' | 'fail' };
export type RunState = {
  i: number;
  seg: { stage: string; dur: number };
  stage: string;
  start: number;
  elapsed: number;
  remaining: number;
  status: 'working' | 'waiting' | 'paused' | 'stopped' | 'watch';
  hist: Past[];
  attempt: number;
  agents: number;
  sentBack: boolean;
};

export type SessionAnswer = { me: Me | null; waiting: string | null; signInAs: string[] };
