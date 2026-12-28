/** Stop or start after a confirmation. A cancelled note is still there next time. */
'use client';
import { useState } from 'react';
import { explain } from '../client';
import { setFactory, useFactory } from './useFactory';

export function useFactorySwitch() {
  const { data, error, mutate } = useFactory();
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const stopped = data?.stopped === true;

  async function confirm() {
    setBusy(true);
    setProblem(null);
    try {
      await mutate(setFactory({ stopped: !stopped, note }), { revalidate: false });
      setAsking(false);
      setNote('');
    } catch (failure) {
      setProblem(explain(failure));
    }
    setBusy(false);
  }

  return { asking, busy, confirm, data, error, note, problem, setAsking, setNote, stopped };
}
