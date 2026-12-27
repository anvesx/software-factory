/** The GitHub panel: what is connected, and the way to connect it or to change it. */
import type { GitHubLink } from '#contracts/ports/accounts/connections.ts';
import type { Part } from '../shared/pieces.ts';
import { button, buttons, facts, lastTest, link, section, words } from '../shared/pieces.ts';
import type { ConnectState } from '../shared/state.ts';
import { repoPicker } from './repo-picker.ts';

const SIGN_IN = '/api/connections/github/start';

export function githubPart(state: ConnectState): Part {
  if (state.view === null) return { body: words('Reading your GitHub connection…'), foot: '' };
  if (state.view.gitHubApp === 'none') return noApp(state.admin);
  const { github, pickRepo } = state.view;
  const picker = pickRepo ? repoPicker(state.repos) : '';
  if (github !== null) return connected(github, picker, state);
  if (pickRepo) return { body: picker, foot: '' };
  return {
    body: words('GitHub is not connected. Sign in there, then choose one repository.'),
    foot: buttons(link(SIGN_IN, 'Sign in at GitHub')),
  };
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

/** Someone who signed in again to change the repo gets the choice under the current one. */
function connected(github: GitHubLink, picker: string, { tested }: ConnectState): Part {
  return {
    body:
      section('Connection', facts([['Repository', `${github.owner}/${github.repo}`]])) +
      lastTest(tested.github) +
      picker,
    foot: buttons(
      button('ctest:github', 'Test'),
      link(SIGN_IN, 'Change'),
      button('cdis:github', 'Disconnect'),
    ),
  };
}
