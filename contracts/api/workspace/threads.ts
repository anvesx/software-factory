/** Private folder and thread shapes used by the Company OS API. */
import type { RunStatus } from '../console.ts';

/** The title a thread has until its first message names it. */
export const UNNAMED_THREAD = 'New thread';

export type Folder = {
  id: string;
  name: string;
  repo: string | null;
  threadCount: number;
  createdAt: string;
};
export type ThreadSummary = {
  id: string;
  folderId: string;
  title: string;
  runId: string | null;
  status: RunStatus | null;
  createdAt: string;
};
export type FoldersView = { folders: Folder[] };
export type ThreadPage = { threads: ThreadSummary[]; next: string | null };
export type ThreadView = { thread: ThreadSummary; folderName: string };
export type NewFolder = { name: string };
export type NewThread = { folderId?: string; runId?: string; title?: string };
export type SyncResult = { added: number; more: boolean };
export type FolderChange = { name: string };
export type ThreadChange = {
  title?: string;
  folderId?: string;
  archived?: boolean;
};
