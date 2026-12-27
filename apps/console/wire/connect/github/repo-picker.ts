/** The repositories a person can connect, and why the others cannot be. */
import type { RepoChoice, ReposView } from '#contracts/api/connections.ts';
import { button, buttons, choice, facts, link, section, words } from '../shared/pieces.ts';

const NONE =
  'The GitHub App has no repository of yours to work on. Install it on one, then sign in again.';

export function repoPicker(view: ReposView | null): string {
  if (view === null) return words('Reading your repositories…');
  const usable = view.repos.filter(({ problem }) => problem === null);
  const others = view.repos.filter(({ problem }) => problem !== null);
  return (
    section('Choose a repository', usable.length > 0 ? choose(usable) : words(NONE)) +
    (others.length > 0 ? section('Not usable', facts(others.map(whyNot))) : '') +
    install(view.installUrl)
  );
}

function whyNot(repo: RepoChoice) {
  return [nameOf(repo), repo.problem ?? ''] as const;
}

function nameOf({ owner, repo }: RepoChoice): string {
  return `${owner}/${repo}`;
}

function choose(repos: readonly RepoChoice[]): string {
  const options = repos.map((repo) => ({
    id: `${repo.installationId}:${repo.repositoryId}`,
    name: nameOf(repo),
  }));
  return (
    choice('github-repo', 'Repository', options) +
    buttons(button('cgithub', 'Connect repository', 'btn pri'))
  );
}

/** The address comes from the server, but only a GitHub page may become a link. */
function install(url: string): string {
  if (!url.startsWith('https://github.com/')) return '';
  return section('Another repository', buttons(link(url, 'Install the GitHub App')));
}
