/** One connected repository: parent branch with Save, Test, Remove. Results stay on the row. */
'use client';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { ConfirmDialog } from '../ConfirmDialog';
import { Notice } from '../Notice';
import { BranchControls } from './BranchControls';
import { useRepoActions } from './useRepoActions';

type Props = { repo: GitHubLink; changed: () => void };

export function RepoRow({ repo, changed }: Props) {
  const actions = useRepoActions(repo, changed);
  const { note, confirm, setConfirm, remove } = actions;
  return (
    <div className="box">
      <h3>
        {repo.owner}/{repo.repo}
      </h3>
      <BranchControls actions={actions} />
      {note && <Notice severity={note.severity}>{note.text}</Notice>}
      <ConfirmDialog
        onCancel={() => setConfirm(false)}
        onConfirm={() => void remove()}
        open={confirm}
        text={`${repo.owner}/${repo.repo} will no longer be used for runs.`}
        title="Remove this repository?"
      />
    </div>
  );
}
