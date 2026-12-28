/** A run is opened through its thread, which the server makes on first use. */
'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useReloadThreads } from '@/components/folders/menu/useChangeThread';
import { createThread } from '@/lib/threads';

export function useOpenRun(runId: string) {
  const router = useRouter();
  const reload = useReloadThreads();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState('');
  const open = async () => {
    setBusy(true);
    setRefused('');
    try {
      const { thread } = await createThread({ runId });
      void reload();
      router.push(`/t/${thread.id}`);
    } catch (error) {
      setRefused(error instanceof Error ? error.message : 'This run could not be opened.');
      setBusy(false);
    }
  };
  return { open, busy, refused };
}
