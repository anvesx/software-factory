/** A coding agent that starts fresh each time and knows only the prompt and the folder it is given. */

const WORKERS = [
  'opus',
  'sonnet',
  'codex',
  'glm',
  'qwen',
  'gemini',
  'gemini-flash',
  'gemini-pro',
  'gemini-checker',
] as const;
/** The workers that are command line tools; the two Gemini ones run on Google's agent kits. */
/** The workers that run on Gemini. `gemini-checker` is a different model, for the hidden tests. */
const GEMINI_WORKERS = ['gemini-flash', 'gemini-pro', 'gemini-checker'] as const;
export type GeminiWorker = (typeof GEMINI_WORKERS)[number];
export type CliWorker = Exclude<Worker, GeminiWorker>;

export const isGemini = (worker: string): worker is GeminiWorker =>
  GEMINI_WORKERS.some((name) => name === worker);
export type Worker = (typeof WORKERS)[number];

/** A note a person wrote to an agent. */
export type Note = { id: string; text: string };

/** Notes people write while the agent works. An agent that cannot take them leaves them waiting. */
export type LiveNotes = {
  waiting(): Promise<Note[]>;
  wereRead(ids: string[]): Promise<void>;
};

export type AgentTask = {
  worker: Worker;
  prompt: string;
  cwd: string;
  /** `read` gives the agent no writable folder, so an edit fails. */
  mode: 'read' | 'edit';
  timeoutMs: number;
  notes?: LiveNotes;
  /** The saved question this belongs to, so that what it costs can be traced to its run. */
  callId?: string;
};

type AgentAnswer = { text: string; worker: Worker; tookMs: number };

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
