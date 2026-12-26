/** A coding agent that starts fresh each time and knows only the prompt and the folder it is given. */

export const WORKERS = [
  'opus',
  'sonnet',
  'codex',
  'glm',
  'qwen',
  'gemini',
  'gemini-flash',
  'gemini-pro',
] as const;
/** The workers that are command line tools; the two Gemini ones run on Google's agent kits. */
export type CliWorker = Exclude<Worker, 'gemini-flash' | 'gemini-pro'>;
export type Worker = (typeof WORKERS)[number];

export type AgentTask = {
  worker: Worker;
  prompt: string;
  cwd: string;
  /** `read` gives the agent no writable folder, so an edit fails. */
  mode: 'read' | 'edit';
  timeoutMs: number;
};

export type AgentAnswer = { text: string; worker: Worker; tookMs: number };

export interface Agent {
  /** Throws `AgentFailed` on a crash, a timeout or an empty answer. */
  ask(task: AgentTask): Promise<AgentAnswer>;
}

export class AgentFailed extends Error {
  constructor(worker: Worker, reason: string) {
    super(`${worker} failed: ${reason}`);
    this.name = 'AgentFailed';
  }
}
