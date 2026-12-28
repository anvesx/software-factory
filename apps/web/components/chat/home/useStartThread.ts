/** The first message of a new chat: makes its thread, saves the message there, then opens it. */
'use client';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { useReloadThreads } from '@/components/folders/menu/useChangeThread';
import { api } from '@/lib/api';
import { createThread, folders } from '@/lib/threads';

const FIRST_FOLDER = 'Chats';

export function useStartThread() {
  const router = useRouter();
  const reload = useReloadThreads();
  // A retry after a failed message reuses the thread, so it never leaves an empty one behind.
  const made = useRef<string | null>(null);
  return async (text: string, clientId: string) => {
    made.current ??= await newThread();
    await api(`/api/threads/${made.current}/messages`, {
      method: 'POST',
      body: JSON.stringify({ clientId, mode: 'saved', text }),
    });
    await reload();
    router.push(`/t/${made.current}`);
  };
}

async function newThread() {
  const { thread } = await createThread({ folderId: await homeFolder() });
  return thread.id;
}

async function homeFolder() {
  const [first] = (await folders()).folders;
  if (first) return first.id;
  await api('/api/folders', { method: 'POST', body: JSON.stringify({ name: FIRST_FOLDER }) });
  const [added] = (await folders()).folders;
  if (!added) throw new Error('The folder was not created.');
  return added.id;
}
