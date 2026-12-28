/** The repositories still to add, the install link and a list refresh. */
'use client';
import { useId } from 'react';
import { useSWRConfig } from 'swr';
import type { RepoChoice, ReposView } from '#contracts/api/connections.ts';
import { Notice } from '../Notice';
import { onGitHub } from './GitHubSetup';

type Props = {
  add: (repo: RepoChoice) => Promise<void>;
  connected: number[];
  data: ReposView;
  failure: string;
};

export function RepoOptions({ add, connected, data, failure }: Props) {
  const { mutate } = useSWRConfig();
  const options = data.repos.filter((repo) => !connected.includes(repo.repositoryId));
  return (
    <>
      {failure && <Notice severity="error">{failure}</Notice>}
      {!options.length && <p>No repository to add.</p>}
      {onGitHub(data.installUrl) && (
        <a className="linkish" href={data.installUrl} rel="noreferrer" target="_blank">
          Install the App on more repositories
        </a>
      )}
      {options.length > 0 && <RepoSelect add={add} options={options} />}
      <div className="chips">
        <button type="button" className="btn ghost sm" onClick={() => void mutate('/github/repos')}>
          Refresh list
        </button>
      </div>
    </>
  );
}

function RepoSelect({ add, options }: { add: Props['add']; options: RepoChoice[] }) {
  const id = useId();
  const pick = (key: string) => {
    const repo = options.find((option) => keyOf(option) === key);
    if (repo) void add(repo);
  };
  return (
    <div className="field">
      <label htmlFor={id}>Add a repository</label>
      <select id={id} className="select" value="" onChange={(e) => pick(e.target.value)}>
        <option value="" disabled>
          Choose…
        </option>
        {options.map((repo) => (
          <option key={keyOf(repo)} value={keyOf(repo)} disabled={repo.problem !== null}>
            {label(repo)}
          </option>
        ))}
      </select>
    </div>
  );
}

const keyOf = (repo: RepoChoice) => `${repo.installationId}:${repo.repositoryId}`;

function label(repo: RepoChoice) {
  return `${repo.owner}/${repo.repo}${repo.problem ? ` (${repo.problem})` : ''}`;
}
