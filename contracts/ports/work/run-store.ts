/** Where runs are kept. Postgres in both places: local server, or Cloud SQL. */
import type { RunEvent } from '../../events/run-event.ts';
import type { EvidenceLog } from '../../handoff/evidence.ts';
import type { Run } from '../../handoff/run.ts';

export type RunChange = Pick<Run, 'state' | 'resumeState' | 'waitingFor' | 'attempt'>;

export interface RunStore {
  /** One live run per ticket: throws `RunExists` when the ticket already has one. */
  create(run: Omit<Run, 'version' | 'updatedAt'>): Promise<Run>;
  get(runId: string): Promise<Run | null>;
  list(customerId: string): Promise<Run[]>;
  /** Saves the change and its event together. Throws `StaleRun` when someone saved first. */
  save(run: Run, change: RunChange, actor: string, note: string): Promise<Run>;
  events(runId: string): Promise<RunEvent[]>;
  evidence(run: Run): EvidenceLog;
}

export class RunExists extends Error {
  constructor(ticketId: string) {
    super(`Ticket ${ticketId} already has a live run`);
    this.name = 'RunExists';
  }
}

export class StaleRun extends Error {
  constructor(runId: string, version: number) {
    super(`Run ${runId} moved on from version ${version}`);
    this.name = 'StaleRun';
  }
}
