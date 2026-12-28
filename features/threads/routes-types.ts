/** Dependencies shared by the private folders and threads HTTP routes. */
import type { Action } from '#contracts/api/actions.ts';
import type { Role } from '#contracts/api/console.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Folders } from '#contracts/ports/work/folders.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';

export type ThreadsDeps = {
  folders: Folders;
  store: RunStore;
  customerId: string;
  allows(role: Role, action: Action): boolean;
  newId(): string;
  now(): Date;
  titleOf(run: Run): Promise<string>;
  /** The name a run's repository is filed under, so one repository has one folder. */
  repoLabel(repo: string): string;
};
