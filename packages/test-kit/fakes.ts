/** Small stand-ins for the ports, so a step can be tested alone. They keep what they were asked. */
import type { EvidenceKind, EvidenceLog, EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { SignedRecord, Signer } from '#contracts/ports/guards/signer.ts';
import type { Agent, AgentTask } from '#contracts/ports/work/agent.ts';
import type { Sandbox, SandboxCommand, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { fingerprint } from '#packages/fingerprint/fingerprint.ts';

export class MemoryEvidence implements EvidenceLog {
  readonly records: { kind: EvidenceKind; body: unknown }[] = [];

  async latest<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K] | null> {
    return (await this.all(kind)).at(-1) ?? null;
  }

  async all<K extends EvidenceKind>(kind: K): Promise<EvidenceMap[K][]> {
    return this.records.filter((r) => r.kind === kind).map((r) => r.body as EvidenceMap[K]);
  }

  async add<K extends EvidenceKind>(kind: K, body: EvidenceMap[K]): Promise<void> {
    this.records.push({ kind, body: structuredClone(body) });
  }
}

/** Answers from a list, in order. `act` can edit the agent's folder, as a real builder would. */
export class FakeAgent implements Agent {
  readonly tasks: AgentTask[] = [];
  readonly #answers: string[];
  readonly #act: (task: AgentTask) => Promise<void>;

  constructor(
    answers: string[],
    act: (task: AgentTask) => Promise<void> = async () => {
      // Intentionally empty - this is a no-op when tests don't need side effects.
    },
  ) {
    this.#answers = [...answers];
    this.#act = act;
  }

  async ask(task: AgentTask) {
    this.tasks.push(task);
    const text = this.#answers.shift();
    if (text === undefined) throw new Error('The test gave the fake agent too few answers');
    await this.#act(task);
    return { text, worker: task.worker, tookMs: 1 };
  }
}

export class FakeSandbox implements Sandbox {
  readonly commands: SandboxCommand[] = [];
  readonly #answer: (command: SandboxCommand) => SandboxResult | Promise<SandboxResult>;

  constructor(answer: (command: SandboxCommand) => SandboxResult | Promise<SandboxResult>) {
    this.#answer = answer;
  }

  async run(command: SandboxCommand): Promise<SandboxResult> {
    this.commands.push(command);
    return this.#answer(command);
  }
}

/** Not secret, but a changed payload no longer matches, which is what the steps rely on. */
export class FakeSigner implements Signer {
  async sign<T>(payload: T): Promise<SignedRecord<T>> {
    return { payload, keyId: 'fake', signature: fingerprint(payload) };
  }

  async verify(record: SignedRecord<unknown>): Promise<boolean> {
    return record.keyId === 'fake' && record.signature === fingerprint(record.payload);
  }
}
