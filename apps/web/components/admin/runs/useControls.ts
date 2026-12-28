/** Sends one run control at a time. A refused one shows its sentence, and the list reloads. */
'use client';
import { useState } from 'react';
import type { RunSummary } from '#contracts/api/console.ts';
import { explain } from '../client';
import type { Control } from './useRuns';
import { control } from './useRuns';

export function useControls(reload: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(run: RunSummary, name: Control, text = '') {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await control(run.id, name, text);
    } catch (failure) {
      setError(explain(failure));
    }
    await reload().catch(() => undefined);
    setBusy(false);
  }

  return { busy, error, send };
}
