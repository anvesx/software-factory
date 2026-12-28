/** The record of every question put to an agent: who was asked, for which run and step, and how it ended. */
import type { RunState } from '../../run-states/states.ts';
import type { Worker } from './agent.ts';

/** The step that asked. `plan-talk` answers a person's question about a plan, outside any step. */
export type Stage = RunState | 'plan-talk';

export type NewAgentCall = {
  runId: string;
  stage: Stage;
  worker: Worker;
  /** Exactly what the agent was sent. A retry is a call of its own. */
  prompt: string;
};

/** `failed` holds the reason. A call whose factory stopped stays open and has no ending. */
export type CallEnding = { tookMs: number; failed: string | null };

export interface AgentCalls {
  /** Saves the question before it is asked, and returns its id. */
  open(call: NewAgentCall): Promise<string>;
  /** Writes the ending once. A second one changes nothing. */
  close(id: string, ending: CallEnding): Promise<void>;
}
