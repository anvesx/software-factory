/** The buttons that add, update, test, remove, or create GitHub connections. */
import type { AppForm, TestView } from '#contracts/api/connections.ts';
import type { Connecting } from '../shared/connecting.ts';
import { boxValue, oneAtATime, readConnections } from '../shared/connecting.ts';

type Parts = Connecting & { postForm: (form: AppForm) => void };
type Actions = Record<string, (arg: string) => void>;

export function githubActions(page: Parts): Actions {
  return {
    cgithub: () => void oneAtATime(page, () => connectRepo(page)),
    cbranch: (id) => void oneAtATime(page, () => saveBranch(page, id)),
    ctestrepo: (id) => void oneAtATime(page, () => testRepo(page, id)),
    cremove: (id) => void oneAtATime(page, () => removeRepo(page, id)),
    capp: () => void oneAtATime(page, () => createApp(page)),
  };
}

async function connectRepo(page: Parts): Promise<void> {
  const picked = boxValue(page.wire, 'github-repo');
  if (picked === '') return page.wire.app.toast('Choose a repository first.', 'amber');
  const [installationId, repositoryId] = picked.split(':');
  await page.wire.api.post('/api/connections/github', {
    installationId: Number(installationId),
    repositoryId: Number(repositoryId),
  });
  await refreshConnections(page);
}

async function refreshConnections(page: Parts): Promise<void> {
  await readConnections(page);
  await page.wire.refresh();
}

async function saveBranch(page: Parts, value: string): Promise<void> {
  const repositoryId = numericId(value);
  if (repositoryId === null) return;
  const branch = boxValue(page.wire, `github-branch-${repositoryId}`);
  if (branch === '') return page.wire.app.toast('Enter a parent branch first.', 'amber');
  await page.wire.api.post('/api/connections/github/branch', { repositoryId, branch });
  await refreshConnections(page);
}

function numericId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

async function testRepo(page: Parts, value: string): Promise<void> {
  const repositoryId = numericId(value);
  if (repositoryId === null) return;
  const result = await page.wire.api.post<TestView>('/api/connections/github/test', {
    repositoryId,
  });
  page.state.tested.github = { repositoryId, ...result };
  page.redraw();
}

async function removeRepo(page: Parts, value: string): Promise<void> {
  const repositoryId = numericId(value);
  if (repositoryId === null) return;
  await page.wire.api.post('/api/connections/github/remove', { repositoryId });
  if (page.state.tested.github?.repositoryId === repositoryId) page.state.tested.github = null;
  await refreshConnections(page);
}

/** GitHub takes over the page and sends the admin back when the app exists. */
async function createApp(page: Parts): Promise<void> {
  const form = await page.wire.api.get<AppForm>('/api/connections/github/app-form');
  page.postForm(form);
}
