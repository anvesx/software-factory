/** The GitHub panel lists every connected repo and the ways to add or disconnect. */
import type { Part } from '../shared/pieces.ts';
import { button, buttons, link, section, words } from '../shared/pieces.ts';
import type { ConnectState } from '../shared/state.ts';
import { repoPicker } from './repo-picker.ts';
import { repoRows } from './repos/repo-row.ts';

const SIGN_IN = '/api/connections/github/start';

export function githubPart(state: ConnectState): Part {
  if (state.view === null) return { body: words('Reading your GitHub connection…'), foot: '' };
  if (state.view.gitHubApp === 'none') return noApp(state.admin);
  const { repos, canAddRepos } = state.view;
  if (repos.length === 0 && !canAddRepos) return notConnected();
  const body = connectedRepos(state) + addRepository(state);
  const foot = repos.length === 0 ? '' : buttons(button('cdis:github', 'Disconnect GitHub'));
  return { body, foot };
}

function noApp(admin: boolean): Part {
  if (!admin) return { body: words('An admin has to create the GitHub App first.'), foot: '' };
  return {
    body: words(
      'The factory reaches GitHub through its own GitHub App. Create it once for everyone.',
    ),
    foot: buttons(button('capp', 'Create the GitHub App', 'btn pri')),
  };
}

function notConnected(): Part {
  return {
    body: words('GitHub is not connected. Sign in there, then choose one repository.'),
    foot: buttons(link(SIGN_IN, 'Sign in at GitHub')),
  };
}

function connectedRepos({ view, tested }: ConnectState): string {
  if (view === null || view.repos.length === 0) return '';
  const explanation = words(
    'Work starts from the parent branch, and pull requests go to the parent branch.',
  );
  return explanation + section('Connections', repoRows(view.repos, tested.github));
}

function addRepository({ view, repos }: ConnectState): string {
  if (view === null) return '';
  if (view.canAddRepos) {
    const connected = new Set(view.repos.map(({ repositoryId }) => repositoryId));
    return repoPicker(repos, connected);
  }
  if (view.repos.length === 0) return '';
  return section(
    'Add a repository',
    buttons(link(SIGN_IN, 'Sign in at GitHub to add a repository')),
  );
}
