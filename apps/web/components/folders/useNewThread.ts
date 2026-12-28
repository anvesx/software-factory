/** Starts a thread in a folder and opens it, keeping the pending and refused states. */
'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createThread } from '@/lib/threads';

export function useNewThread(folderId: string, created: () => Promise<unknown>) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const add = async () => {
    setBusy(true);
    setFailure('');
    try {
      const { thread } = await createThread({ folderId });
      router.push(`/t/${thread.id}`);
      await created();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The thread was not created.');
    }
    setBusy(false);
  };
  return { add, busy, failure };
}
