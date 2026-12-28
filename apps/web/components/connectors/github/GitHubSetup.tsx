/** Admin step: create the GitHub App by posting its manifest to github.com. */
'use client';
import { useEffect, useRef, useState } from 'react';
import type { AppForm } from '#contracts/api/connections.ts';
import { get, messageOf } from '../client';
import { Notice } from '../Notice';

export const onGitHub = (address: string) => address.startsWith('https://github.com/');

export function GitHubSetup({ admin }: { admin: boolean }) {
  const [form, setForm] = useState<AppForm | null>(null);
  const [error, setError] = useState('');
  const element = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (form) element.current?.submit();
  }, [form]);
  const create = async () => {
    try {
      const answer = await get<AppForm>('/github/app-form');
      if (!onGitHub(answer.action))
        throw new Error('The factory returned an address that is not on github.com.');
      setForm(answer);
    } catch (failure) {
      setError(messageOf(failure));
    }
  };
  if (!admin)
    return <p>An admin must create the GitHub App before repositories can be connected.</p>;
  return (
    <>
      <p>GitHub is not set up yet. Create the GitHub App first.</p>
      {error && <Notice severity="error">{error}</Notice>}
      <div className="chips">
        <button type="button" className="btn primary sm" onClick={() => void create()}>
          Create the GitHub App
        </button>
      </div>
      {form && (
        <form action={form.action} method="post" ref={element}>
          <input name="manifest" type="hidden" value={form.manifest} />
        </form>
      )}
    </>
  );
}
