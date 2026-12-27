/** The buttons that connect GitHub. Signing in there is a plain link, not a button. */
import type { AppForm } from '#contracts/api/connections.ts';
import type { Connecting } from '../shared/connecting.ts';
import { boxValue, oneAtATime, readConnections } from '../shared/connecting.ts';

type Parts = Connecting & { postForm: (form: AppForm) => void };

export function githubActions(page: Parts): Record<string, (arg: string) => void> {
  const { wire, state, postForm } = page;

  const connectRepo = async () => {
    const picked = boxValue(wire, 'github-repo');
    if (picked === '') return wire.app.toast('Choose a repository first.', 'amber');
    const [installationId, repositoryId] = picked.split(':');
    await wire.api.post('/api/connections/github', {
      installationId: Number(installationId),
      repositoryId: Number(repositoryId),
    });
    state.tested.github = null;
    await readConnections(page);
    await wire.refresh();
  };

  /** GitHub takes over the page from here, and sends the admin back when the app exists. */
  const createApp = async () => {
    postForm(await wire.api.get<AppForm>('/api/connections/github/app-form'));
  };

  return {
    cgithub: () => void oneAtATime(page, connectRepo),
    capp: () => void oneAtATime(page, createApp),
  };
}
