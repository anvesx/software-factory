/** SQL row mapping for the private folder connector. */
import type { Folder, ThreadSummary } from '#contracts/api/workspace/threads.ts';

export type FolderRow = Omit<Folder, 'createdAt' | 'threadCount'> & {
  createdAt: Date;
  threadCount: string;
};
export type ThreadRow = Omit<ThreadSummary, 'createdAt' | 'status'> & {
  createdAt: Date;
  status: null;
};

export function folder(row: FolderRow): Folder {
  return { ...row, threadCount: Number(row.threadCount), createdAt: row.createdAt.toISOString() };
}

export function thread(row: ThreadRow): ThreadSummary {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

export const FOLDER = `f.id, f.name, f.repo, f.created_at as "createdAt",
  count(t.id)::text as "threadCount"`;
export const THREAD = `t.id, t.folder_id as "folderId", t.title, t.run_id as "runId",
  t.created_at as "createdAt", null::text as status`;
