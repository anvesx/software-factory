/** One `Agent` over six workers: each is a command line tool run inside the sandbox. */
import type { Agent, CliWorker, Worker } from '#contracts/ports/work/agent.ts';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { crashText } from '#packages/agent-kit/crash-text.ts';
import { answerIn } from './answer.ts';

type Command = { command: string; args: string[] };

const kiro = (model: string, prompt: string): Command => ({
  command: 'kiro-cli',
  args: ['chat', '--no-interactive', '--trust-all-tools', '--model', model, prompt],
});

const COMMANDS: Record<CliWorker, (prompt: string) => Command> = {
  opus: (prompt) => kiro('claude-opus-5.5', prompt),
  sonnet: (prompt) => kiro('claude-sonnet-5.6', prompt),
  glm: (prompt) => kiro('glm-5', prompt),
  qwen: (prompt) => kiro('qwen3-coder-next', prompt),
  // Codex's own lock is off because ours is the lock, and two cannot nest.
  codex: (prompt) => ({
    command: 'codex',
    args: [
      ...['exec', '-m', 'gpt-5.6-terra', '--skip-git-repo-check'],
      ...['-s', 'danger-full-access', prompt],
    ],
  }),
  gemini: (prompt) => ({
    command: 'agy',
    args: [
      ...['-p', prompt, '--model', 'gemini-3.8-flash-medium'],
      ...['--mode', 'accept-edits', '--print-timeout', '600s'],
    ],
  }),
};

export function agentCli(options: {
  sandbox: Sandbox;
  stateDirs: Record<CliWorker, string[]>;
  now: () => number;
}): Agent {
  const { sandbox, stateDirs, now } = options;
  return {
    async ask({ worker, prompt, cwd, mode, timeoutMs }) {
      if (!isCli(worker)) throw new AgentFailed(worker, 'it is not a command line tool');
      const started = now();
      const result = await sandbox.run({
        ...commandFor(worker, prompt),
        cwd,
        writable: mode === 'edit' ? [...stateDirs[worker], cwd] : [...stateDirs[worker]],
        network: 'model-door',
        timeoutMs,
      });
      return { text: checked(worker, result), worker, tookMs: now() - started };
    },
  };
}

export function commandFor(worker: CliWorker, prompt: string): Command {
  return COMMANDS[worker](prompt);
}

function checked(worker: Worker, result: SandboxResult): string {
  const fail = (cause: string) => new AgentFailed(worker, `${cause}: ${crashText(result.output)}`);
  if (result.timedOut) throw fail('timed out');
  if (result.exitCode !== 0) throw fail(`exit ${result.exitCode}`);
  const text = answerIn(worker, result.output);
  if (!text) throw fail('empty answer');
  return text;
}

function isCli(worker: Worker): worker is CliWorker {
  return Object.hasOwn(COMMANDS, worker);
}
