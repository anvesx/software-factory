/** Step 05: an agent reads the real code and names the cause and the files. Code checks the names. */
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { Agent, AgentTask, Worker } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { askJson } from '#packages/agent-kit/ask-json.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { openRunRoom, setUpRoom } from '#packages/run-rooms/run-rooms.ts';
import { checkAnswer } from './answer.ts';
import { diagnosePrompt } from './prompt.ts';

const TEN_MINUTES = 600_000;

type Deps = {
  agent: Agent;
  sandbox: Sandbox;
  workDir: string;
  worker: Worker;
};

export function diagnoseStep(deps: Deps): Step {
  return async (context) => {
    const { run, repo, evidence } = context;
    if (await evidence.latest('diagnosis')) return { kind: 'done', note: 'Already diagnosed' };
    const place = { workDir: deps.workDir, runId: run.id, name: 'read' as const };
    const room = await openRunRoom({ ...place, remoteUrl: repo.remoteUrl });
    // The factory reads the run's parent branch: a repo profile names no other.
    const base = await room.commitOf(`origin/${repo.parentBranch}`);
    await room.checkout(base);
    try {
      await setUpRoom(deps.sandbox, repo, room);
    } catch (error) {
      return { kind: 'needs-access', what: error instanceof Error ? error.message : String(error) };
    }
    const found = await askForCause(deps, { room, base, context });
    await evidence.add('diagnosis', { base, ...found });
    return { kind: 'done', note: `The change belongs in ${found.files.join(', ')}` };
  };
}

type Reading = { room: GitRoom; base: string; context: StepContext };

async function askForCause({ agent, worker }: Deps, { room, base, context }: Reading) {
  const { ticket, evidence } = context;
  const intent = await evidence.latest('intent');
  if (!intent) throw new Error('Diagnose needs an intent record');
  const prompt = diagnosePrompt(ticket, intent, await evidence.all('answer'));
  // The commit's own list, so a file the agent creates in the room does not count as existing.
  const listed = await room.git('ls-tree', '-r', '-z', '--name-only', base);
  const check = checkAnswer(new Set(listed.split('\0')), ticket.allowedPaths);
  const task = {
    worker,
    mode: 'read' as const,
    cwd: room.files,
    timeoutMs: TEN_MINUTES,
  };
  try {
    return await askJson(agent, { ...task, prompt } satisfies AgentTask, check);
  } finally {
    await room.checkout(base);
  }
}
