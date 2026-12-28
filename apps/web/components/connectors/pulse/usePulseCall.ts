/** Pulse form state plus one request at a time; a newer edit or leaving drops older answers. */
'use client';
import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Choice } from '#contracts/api/connections.ts';
import { messageOf, post } from '../client';

export type Form = {
  url: string;
  token: string;
  projects: Choice[];
  projectId: string;
  people: Choice[];
  personId: string;
  busy: boolean;
  error: string;
};

export function usePulseCall(start: () => Form) {
  const [form, setForm] = useState(start);
  const latest = useRef(0);
  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );
  const patch = (change: Partial<Form>) => setForm((current) => ({ ...current, ...change }));
  const reset = (next: Form) => {
    latest.current += 1;
    setForm(next);
  };
  return { form, patch, reset, setForm, call: caller(latest, patch) };
}

export type PulseCall = {
  form: Form;
  patch: (change: Partial<Form>) => void;
  reset: (next: Form) => void;
  setForm: Dispatch<SetStateAction<Form>>;
  call: ReturnType<typeof caller>;
};

function caller(latest: { current: number }, patch: (change: Partial<Form>) => void) {
  return async <T>(path: string, body: object, done: (answer: T) => void) => {
    const ticket = ++latest.current;
    const current = () => ticket === latest.current;
    patch({ busy: true, error: '' });
    await post<T>(path, body)
      .then((answer) => current() && done(answer))
      .catch((error) => current() && patch({ error: messageOf(error) }));
    if (current()) patch({ busy: false });
  };
}
