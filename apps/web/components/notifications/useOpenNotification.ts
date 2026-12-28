/** Marks a notification read and opens its run's thread, which the server makes if needed. */
'use client';
import { useRouter } from 'next/navigation';
import type { NotificationView } from '#contracts/api/workspace/notifications.ts';
import { createThread } from '@/lib/threads';
import { markRead } from './useNotifications';

export function useOpenNotification(
  attempt: (work: () => Promise<unknown>) => Promise<unknown>,
  close: () => void,
) {
  const router = useRouter();
  // The popover stays open if this fails, so the failure can be read.
  return (item: NotificationView) =>
    void attempt(async () => {
      if (!item.read) await markRead(item.id);
      const { thread } = await createThread({ runId: item.runId });
      close();
      router.push(`/t/${thread.id}`);
    });
}
