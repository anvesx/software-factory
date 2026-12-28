/** Reads what the factory solved and what it cost. Money is in micros: millionths of a US dollar. */
import type { AnyState } from '../../run-states/states.ts';
import type { Stage } from '../work/agent-calls.ts';

/** From `from`, up to but not including `to`. */
export type Period = { from: Date; to: Date };

export type Cost = {
  micros: number;
  /** The part of `micros` that was set aside and never settled, so it may be too high. */
  estimatedMicros: number;
  inputTokens: number;
  outputTokens: number;
  /** Calls whose tokens were never reported. When above zero, the token counts are too low. */
  callsWithoutTokens: number;
};

export type RunUsage = Cost & {
  runId: string;
  ticketId: string;
  repo: string;
  state: AnyState;
  startedAt: Date;
  /** Null while the run goes on. */
  endedAt: Date | null;
  /** Null when the run did not get that far, or ran before this was saved. */
  filesExpected: number | null;
  filesChanged: number | null;
  attempts: number;
  models: string[];
};

export type AgentCallUsage = Cost & {
  id: string;
  stage: Stage;
  worker: string;
  /** The Gemini models that answered. Empty when none was reached. */
  models: string[];
  prompt: string;
  at: Date;
  tookMs: number | null;
  failed: string | null;
};

export interface Usage {
  /** Runs that started in the period, newest first. */
  runs(customerId: string, period: Period): Promise<RunUsage[]>;
  /** Every Gemini call made in the period, also those that belong to no run. Dearest first. */
  byModel(period: Period): Promise<(Cost & { model: string })[]>;
  /** The same calls by step. `stage` is null for those that belong to no run. Dearest first. */
  byStage(period: Period): Promise<(Cost & { stage: Stage | null })[]>;
  /** Every question of one run, oldest first. Null when this customer has no such run. */
  calls(customerId: string, runId: string): Promise<AgentCallUsage[] | null>;
}
