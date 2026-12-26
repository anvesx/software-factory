/** Runs one command in a locked room. Local: macOS sandbox-exec. Cloud: a Cloud Run job. */

export type SandboxCommand = {
  command: string;
  args: string[];
  cwd: string;
  /** The only folders the command may write to, besides its own temp folder. */
  writable: string[];
  /** `none` blocks all network. `model-door` allows only the model door's port. */
  network: 'none' | 'model-door';
  /** One port on this machine that the command may listen on and call itself through. */
  listenPort?: number;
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
