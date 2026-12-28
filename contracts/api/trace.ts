/** The safe, bounded records shown in one run's trace pane. */

import type { AgentCallUsage } from '../ports/accounts/usage.ts';
import type { ConsoleStage, RunStatus, StageView } from './console.ts';

export type Fact = { label: string; values: string[]; cut: boolean };
export type TraceCall = {
  id: string;
  worker: string;
  models: string[];
  at: string;
  tookMs: number | null;
  failed: boolean;
  inputTokens: number | null;
  outputTokens: number | null;
  prompt: 'readable' | 'hidden';
};
export type TraceStage = StageView & {
  input: Fact[];
  context: Fact[];
  output: Fact[];
  calls: TraceCall[];
};
export type Estimate = { typicalSeconds: number; spentSeconds: number; samples: number };
export type TraceView = {
  runId: string;
  version: number;
  status: RunStatus;
  current: ConsoleStage;
  now: string;
  estimate: Estimate | null;
  stages: TraceStage[];
};
export type PromptView = {
  id: AgentCallUsage['id'];
  prompt: string;
  cut: boolean;
  failure: string | null;
};
