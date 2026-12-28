/** Repositories available to add, including disabled choices and the installation link. */
import type { RepoChoice, ReposView } from '#contracts/api/connections.ts';
import { htmlEscape } from '../../words/escape.ts';
import { button, buttons, link, section, words } from '../shared/pieces.ts';

const ALL_CONNECTED = 'All offered repositories are already connected.';

export function repoPicker(view: ReposView | null, connected: ReadonlySet<number>): string {
  if (view === null) return section('Add a repository', words('Reading your repositories…'));
  const offered = view.repos.filter((repo) => !connected.has(repo.repositoryId));
  const choices = offered.length === 0 ? words(ALL_CONNECTED) : repoChoices(offered);
  return section('Add a repository', choices + install(view.installUrl));
}

function repoChoices(repos: readonly RepoChoice[]): string {
  const usable = repos.some(({ problem }) => problem === null);
  return (
    '<label class="lab" for="github-repo">Repository</label>' +
    '<select class="note" id="github-repo" style="min-height:0">' +
    repos.map(repoOption).join('') +
    '</select>' +
    (usable ? buttons(button('cgithub', 'Add repository', 'btn pri')) : '')
  );
}

function repoOption(repo: RepoChoice): string {
  const value = `${repo.installationId}:${repo.repositoryId}`;
  const problem = repo.problem === null ? '' : ` — ${repo.problem}`;
  const text = `${repo.owner}/${repo.repo} — ${repo.parentBranch}${problem}`;
  const disabled = repo.problem === null ? '' : ' disabled';
  return `<option value="${htmlEscape(value)}"${disabled}>${htmlEscape(text)}</option>`;
}

/** The address comes from the server, but only an HTTPS GitHub page may become a link. */
function install(value: string): string {
  const url = githubUrl(value);
  if (url === null) return '';
  return buttons(link(url, 'Install the App in another organisation'));
}

function githubUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' ? url.href : null;
  } catch {
    return null;
  }
}
