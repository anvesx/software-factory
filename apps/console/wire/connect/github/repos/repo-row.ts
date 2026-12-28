/** One connected GitHub repository with its branch and repository-specific actions. */
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { htmlEscape } from '../../../words/escape.ts';
import { button, buttons, lastTest, section } from '../../shared/pieces.ts';
import type { GitHubTest } from '../../shared/state.ts';

export function repoRows(repos: readonly GitHubLink[], tested: GitHubTest | null): string {
  return repos.map((repo) => repoRow(repo, tested)).join('');
}

function repoRow(repo: GitHubLink, tested: GitHubTest | null): string {
  const name = `${repo.owner}/${repo.repo}`;
  const id = `github-branch-${repo.repositoryId}`;
  const result = tested?.repositoryId === repo.repositoryId ? lastTest(tested) : '';
  return section(name, branchBox(id, repo.parentBranch) + repoButtons(repo, name) + result);
}

/** `data-keep` keeps a typed branch when a late answer draws the panel again. */
function branchBox(id: string, branch: string): string {
  return (
    `<label class="lab" for="${id}">Parent branch</label>` +
    `<input class="note" id="${id}" data-keep="${id}" value="${htmlEscape(branch)}" ` +
    'autocomplete="off" style="min-height:0">'
  );
}

function repoButtons(repo: GitHubLink, name: string): string {
  const id = repo.repositoryId;
  return buttons(
    button(`cbranch:${id}`, 'Save branch', 'btn', `Save parent branch for ${name}`),
    button(`ctestrepo:${id}`, 'Test', 'btn', `Test ${name}`),
    button(`cremove:${id}`, 'Remove', 'btn', `Remove ${name}`),
  );
}
