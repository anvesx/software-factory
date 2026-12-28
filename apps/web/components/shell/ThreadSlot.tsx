/** Thread screen ownership boundary: loads the thread, then hands it to the screen. */
'use client';
import useSWR from 'swr';
import type { ThreadView } from '#contracts/api/workspace/threads.ts';
import { Thread } from '@/components/chat/Thread';
import { api } from '@/lib/api';

const thread = (id: string) => api<ThreadView>(`/api/threads/${id}`);

export function ThreadSlot({ threadId }: { threadId: string }) {
  const result = useSWR(['thread', threadId], () => thread(threadId));
  if (result.error)
    return (
      <p className="empty" role="alert">
        This thread is unavailable.
      </p>
    );
  if (!result.data) return <p className="empty">Loading thread…</p>;
  return <Thread thread={result.data.thread} threadId={threadId} />;
}
