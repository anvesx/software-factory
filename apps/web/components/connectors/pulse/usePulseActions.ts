/** Test and Disconnect for a connected Pulse, with the result kept on the page. */
'use client';
import { useState } from 'react';
import type { TestView } from '#contracts/api/connections.ts';
import { messageOf, post } from '../client';

type Note = { severity: 'success' | 'error'; text: string };

export function usePulseActions(refresh: () => Promise<unknown>) {
  const [note, setNote] = useState<Note | null>(null);
  const [confirm, setConfirm] = useState(false);
  const attempt = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      setNote({ severity: 'error', text: messageOf(error) });
    }
  };
  const test = () =>
    attempt(async () => {
      const result = await post<TestView>('/pulse/test');
      setNote({ severity: result.ok ? 'success' : 'error', text: result.note });
    });
  const drop = () =>
    attempt(async () => {
      setConfirm(false);
      await post('/pulse/drop');
      await refresh();
    });
  return { confirm, drop, note, setConfirm, test };
}
