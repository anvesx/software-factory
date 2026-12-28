/** Choose a repository to add. Rows with a problem are disabled and say why. */
'use client';
import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import type { RepoChoice, ReposView } from '#contracts/api/connections.ts';
import { connectionsKey, get, messageOf, post } from '../client';
import { Notice } from '../Notice';
import { RepoOptions } from './RepoOptions';
import { SignIn } from './SignIn';

export function RepoPicker({ connected }: { connected: number[] }) {
  const { data, error } = useSWR('/github/repos', () => get<ReposView>('/github/repos'), {
    revalidateOnFocus: false,
  });
  const { add, failure } = useAddRepo();
  if (error)
    return (
      <>
        <Notice severity="error">{error.message}</Notice>
        <SignIn again />
      </>
    );
  if (!data)
    return (
      <p className="hint" role="status">
        Loading repositories…
      </p>
    );
  return <RepoOptions add={add} connected={connected} data={data} failure={failure} />;
}

function useAddRepo() {
  const { mutate } = useSWRConfig();
  const [failure, setFailure] = useState('');
  const add = async ({ installationId, repositoryId }: RepoChoice) => {
    try {
      await post('/github', { installationId, repositoryId });
      await mutate(connectionsKey);
    } catch (problem) {
      setFailure(messageOf(problem));
    }
  };
  return { add, failure };
}
