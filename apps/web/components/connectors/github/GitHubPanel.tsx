/** GitHub body: set up the App, sign in, add repositories, manage connected ones. */
'use client';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { ConfirmDialog } from '../ConfirmDialog';
import { connectionsKey, messageOf, post } from '../client';
import { Notice } from '../Notice';
import { GitHubSetup } from './GitHubSetup';
import { RepoPicker } from './RepoPicker';
import { RepoRow } from './RepoRow';
import { SignIn } from './SignIn';

type Props = { view: ConnectionsView; admin: boolean };

export function GitHubPanel({ view, admin }: Props) {
  const { mutate } = useSWRConfig();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const changed = () => void mutate(connectionsKey);
  const drop = async () => {
    setConfirm(false);
    try {
      await post('/github/drop');
      changed();
    } catch (failure) {
      setError(messageOf(failure));
    }
  };
  if (view.gitHubApp === 'none') return <GitHubSetup admin={admin} />;
  return (
    <>
      {error && <Notice severity="error">{error}</Notice>}
      {view.repos.map((repo) => (
        <RepoRow changed={changed} key={repo.repositoryId} repo={repo} />
      ))}
      {view.canAddRepos ? (
        <RepoPicker connected={view.repos.map((repo) => repo.repositoryId)} />
      ) : (
        <SignIn again={view.repos.length > 0} />
      )}
      {!view.repos.length && <p className="empty">No repository is connected.</p>}
      {view.repos.length > 0 && (
        <div className="chips">
          <button type="button" className="btn danger sm" onClick={() => setConfirm(true)}>
            Disconnect GitHub
          </button>
        </div>
      )}
      <ConfirmDialog
        onCancel={() => setConfirm(false)}
        onConfirm={() => void drop()}
        open={confirm}
        text="All your repositories and your GitHub sign-in are forgotten."
        title="Disconnect GitHub?"
      />
    </>
  );
}
