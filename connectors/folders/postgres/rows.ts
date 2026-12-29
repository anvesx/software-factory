/** SQL row mapping for the private folder connector. */
import type { Folder, ThreadSummary } from '#contracts/api/workspace/threads.ts';

export type FolderRow = Omit<Folder, 'createdAt' | 'threadCount'> & {
  createdAt: Date;
  threadCount: string;
};
export type ThreadRow = Omit<ThreadSummary, 'createdAt'> & {
  createdAt: Date;
};

export function folder(row: FolderRow): Folder {
  return { ...row, threadCount: Number(row.threadCount), createdAt: row.createdAt.toISOString() };
}

export function thread(row: ThreadRow): ThreadSummary {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

export const FOLDER = `f.id, f.name, f.repo, f.created_at as "createdAt",
  count(t.id)::text as "threadCount"`;
/** The same mapping as `runStatus`, in SQL so a list can be filtered before it is paged. */
export const STATUS = `(select case
  when r.waiting_for='answer' or r.waiting_for like '%-approval' then 'waiting'
  when r.state in ('paused','failed') then r.state
  when r.state='cancelled' then 'stopped'
  when r.state='closed' then 'done'
  else 'working' end from runs r where r.id=t.run_id)`;
const PULLS = `(select count(distinct e.body->>'number')::int from evidence e
  where e.run_id=t.run_id and e.kind='pull-request')`;
export const THREAD = `t.id, t.folder_id as "folderId", t.title, t.run_id as "runId",
  t.created_at as "createdAt", ${STATUS} as status, ${PULLS} as "pullRequests"`;
