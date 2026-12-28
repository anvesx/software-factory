/** Posts one run decision at a time and keeps the server's refusal to show. */
'use client';
import { useRef, useState } from 'react';
import { api } from '@/lib/api';

export type RunAction = ReturnType<typeof useRunAction>;

export function useRunAction(runId: string | null, changed: () => Promise<unknown>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const act = async (name: string, body: object = {}) => {
    if (!runId || running.current) return;
    running.current = true;
    setBusy(true);
    setError(await post(`/api/runs/${runId}/${name}`, body));
    await changed().catch(() => undefined);
    running.current = false;
    setBusy(false);
  };
  return { act, busy, error };
}

/** Empty when the server took it, else why it did not. */
async function post(path: string, body: object) {
  try {
    await api(path, { body: JSON.stringify(body), method: 'POST' });
    return '';
  } catch (reason) {
    return reason instanceof Error ? reason.message : 'That did not work.';
  }
}
