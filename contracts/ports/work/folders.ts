/** Owner-scoped persistence for private folders and threads. */
import type {
  Folder,
  ThreadChange,
  ThreadPage,
  ThreadState,
  ThreadSummary,
} from '#contracts/api/workspace/threads.ts';

export type OwnerScope = { customerId: string; ownerId: string };
export type ThreadDraft = {
  id: string;
  folderId: string;
  runId: string | null;
  title: string;
  createdAt: string;
};
/** Thrown by `create` and `rename`: names are compared without upper and lower case. */
export class FolderNameTaken extends Error {
  override readonly name = 'FolderNameTaken';
}

export type PageOptions = {
  folderId?: string;
  q?: string;
  cursor?: string;
  limit: number;
  /** Only threads in one of these states; every thread when absent. */
  shown?: readonly ThreadState[];
};

export interface Folders {
  list(scope: OwnerScope): Promise<Folder[]>;
  get(scope: OwnerScope, id: string): Promise<Folder | null>;
  create(scope: OwnerScope, folder: Omit<Folder, 'threadCount'>): Promise<Folder>;
  rename(scope: OwnerScope, id: string, name: string): Promise<Folder | null>;
  repoFolder(
    scope: OwnerScope,
    repo: string,
    draft: Omit<Folder, 'threadCount' | 'repo'>,
  ): Promise<Folder>;
  thread(scope: OwnerScope, id: string): Promise<ThreadSummary | null>;
  forRun(scope: OwnerScope, runId: string): Promise<ThreadSummary | null>;
  /** Returns the thread already there when the person has one for the run: its id is not the draft's. */
  add(scope: OwnerScope, draft: ThreadDraft): Promise<ThreadSummary>;
  change(scope: OwnerScope, id: string, change: ThreadChange): Promise<ThreadSummary | null>;
  page(scope: OwnerScope, options: PageOptions): Promise<ThreadPage>;
}
