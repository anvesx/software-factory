/** A run store in memory, for tests of steps, features and services. Keeps the port's two promises. */
import type { RunEvent } from '#contracts/events/run-event.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunChange, RunStore } from '#contracts/ports/work/run-store.ts';
import { RunExists, StaleRun } from '#contracts/ports/work/run-store.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { MemoryEvidence } from './fakes.ts';

const AT = '2026-01-01T00:00:00.000Z';

export class MemoryRunStore implements RunStore {
  readonly #runs = new Map<string, Run>();
  readonly #events: RunEvent[] = [];
  readonly #evidence = new Map<string, MemoryEvidence>();

  async create(run: Omit<Run, 'version' | 'updatedAt'>): Promise<Run> {
    const live = [...this.#runs.values()].some(
      (r) => r.customerId === run.customerId && r.ticketId === run.ticketId && !isFinal(r.state),
    );
    if (live) throw new RunExists(run.ticketId);
    const saved = { ...run, version: 1, updatedAt: AT };
    this.#keep(saved, null, 'factory', 'Run opened');
    return saved;
  }

  #keep(run: Run, from: Run['state'] | null, actor: string, note: string): void {
    this.#runs.set(run.id, run);
    const { id: runId, customerId, version, state: to } = run;
    this.#events.push({ runId, customerId, version, at: AT, from, to, actor, note });
  }

  async get(runId: string): Promise<Run | null> {
    return this.#runs.get(runId) ?? null;
  }

  async list(customerId: string): Promise<Run[]> {
    return [...this.#runs.values()].filter((run) => run.customerId === customerId);
  }

  async save(run: Run, change: RunChange, actor: string, note: string): Promise<Run> {
    const kept = this.#runs.get(run.id);
    if (kept?.version !== run.version) throw new StaleRun(run.id, run.version);
    // Built on the kept run: as in Postgres, a save changes only what a change may hold.
    const saved = { ...kept, ...change, version: run.version + 1 };
    this.#keep(saved, run.state, actor, note);
    return saved;
  }

  async events(runId: string): Promise<RunEvent[]> {
    return this.#events.filter((event) => event.runId === runId);
  }

  evidence(run: Run): MemoryEvidence {
    const log = this.#evidence.get(run.id) ?? new MemoryEvidence();
    this.#evidence.set(run.id, log);
    return log;
  }
}
