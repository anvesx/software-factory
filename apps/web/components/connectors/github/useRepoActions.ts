/** Save, Test and Remove for one repository; each result stays on its row. */
'use client';
import { useState } from 'react';
import type { TestView } from '#contracts/api/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { messageOf, post } from '../client';

type Note = { severity: 'success' | 'error'; text: string };

export function useRepoActions(repo: GitHubLink, changed: () => void) {
  const [branch, setBranch] = useState(repo.parentBranch);
  const [note, setNote] = useState<Note | null>(null);
  const [confirm, setConfirm] = useState(false);
  const { repositoryId } = repo;
  const attempt = async (work: () => Promise<Note | null>) => {
    try {
      setNote(await work());
    } catch (error) {
      setNote({ severity: 'error', text: messageOf(error) });
    }
  };
  const save = () => attempt(() => saveBranch(repositoryId, branch.trim(), changed));
  const test = () => attempt(() => testRepo(repositoryId));
  const remove = () =>
    attempt(async () => {
      setConfirm(false);
      await post('/github/remove', { repositoryId });
      changed();
      return null;
    });
  return { branch, confirm, note, remove, save, setBranch, setConfirm, test };
}

type RepositoryId = GitHubLink['repositoryId'];

async function saveBranch(repositoryId: RepositoryId, branch: string, changed: () => void) {
  if (!branch) return null;
  await post('/github/branch', { repositoryId, branch });
  changed();
  return { severity: 'success', text: 'Branch saved.' } as const;
}

async function testRepo(repositoryId: RepositoryId): Promise<Note> {
  const result = await post<TestView>('/github/test', { repositoryId });
  return { severity: result.ok ? 'success' : 'error', text: result.note };
}
