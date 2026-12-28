/** Sends one change at a time, asks first for a deactivation or an admin grant, then reloads. */
'use client';
import { useState } from 'react';
import type { ChangeBody } from '#contracts/api/people.ts';
import { explain } from '../client';
import type { Row } from './usePeople';
import { change } from './usePeople';

export type Pending = { person: Row; body: ChangeBody };

export function usePeopleActions(reload: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  async function send(person: Row, body: ChangeBody) {
    setPending(null);
    setBusy(true);
    setError(null);
    try {
      await change(person.id, body);
    } catch (failure) {
      setError(explain(failure));
    }
    await reload().catch(() => undefined);
    setBusy(false);
  }

  function ask(person: Row, body: ChangeBody) {
    if (needsConfirm(body)) setPending({ person, body });
    else void send(person, body);
  }

  return { ask, busy, error, pending, send, cancel: () => setPending(null) };
}

function needsConfirm(body: ChangeBody): boolean {
  return body.active === false || body.role === 'admin';
}
