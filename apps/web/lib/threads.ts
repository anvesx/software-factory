/** Folder and thread requests kept outside the presentation components. */
import type {
  FoldersView,
  NewThread,
  SyncResult,
  ThreadChange,
  ThreadPage,
  ThreadView,
} from '#contracts/api/workspace/threads.ts';
import { api } from './api';

export const folders = () => api<FoldersView>('/api/folders');
export const folderThreads = (id: string, next?: string) =>
  api<ThreadPage>(next ?? `/api/folders/${id}/threads`);
export const searchThreads = (query: string) =>
  api<ThreadPage>(`/api/threads?q=${encodeURIComponent(query)}`);
export const createThread = (body: NewThread) =>
  api<ThreadView>('/api/threads', { method: 'POST', body: JSON.stringify(body) });
export const syncThreads = () =>
  api<SyncResult>('/api/threads/sync', { method: 'POST', body: '{}' });
export const changeThread = (id: string, body: ThreadChange) =>
  api<ThreadView>(`/api/threads/${id}`, { method: 'POST', body: JSON.stringify(body) });
