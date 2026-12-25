/** Runs one command in a locked room. Local: macOS sandbox-exec. Cloud: a Cloud Run job. */

export type SandboxCommand = {
  command: string;
  args: string[];
  cwd: string;
  /** The only folders the command may write to, besides its own temp folder. */
  writable: string[];
  /** `none` blocks all network. `model-door` allows only the model door's port. */
  network: 'none' | 'model-door';
  timeoutMs: number;
};

export type SandboxResult = {
  exitCode: number | null;
  output: string;
  timedOut: boolean;
};

export interface Sandbox {
  run(command: SandboxCommand): Promise<SandboxResult>;
}
