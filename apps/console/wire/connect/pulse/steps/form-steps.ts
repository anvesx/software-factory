/** The three steps of the Pulse form: what each one sends, and what it keeps of the answer. */
import type { ProjectsView, PulsePeopleView } from '#contracts/api/connections.ts';
import type { Wire } from '../../../page.ts';
import type { Connecting } from '../../shared/connecting.ts';
import { boxValue, readConnections } from '../../shared/connecting.ts';
import type { PulseForm } from '../../shared/state.ts';

export async function readProjects(page: Connecting, form: PulseForm): Promise<void> {
  const { wire } = page;
  const token = boxValue(wire, 'pulse-token');
  const url = boxValue(wire, 'pulse-url') || form.url;
  if (token === '') return wire.app.toast('Enter a token first.', 'amber');
  emptyTokenBox(wire);
  const { projects } = await wire.api.post<ProjectsView>('/api/connections/pulse/projects', {
    ...{ url, token },
  });
  keep(page, form, { url, token, projects });
}

function emptyTokenBox(wire: Wire): void {
  const box = wire.app.$('pulse-token') as HTMLInputElement | null;
  if (box) box.value = '';
}

/** An answer for a form that was closed meanwhile is dropped. */
function keep({ state, redraw }: Connecting, form: PulseForm, answer: Partial<PulseForm>): void {
  if (state.form !== form) return;
  Object.assign(form, answer);
  redraw();
}

export async function readPeople(page: Connecting, form: PulseForm): Promise<void> {
  const { wire } = page;
  const projectId = boxValue(wire, 'pulse-project');
  if (projectId === '') return wire.app.toast('Choose a project first.', 'amber');
  const { url, token } = form;
  const { people } = await wire.api.post<PulsePeopleView>('/api/connections/pulse/people', {
    ...{ url, token, projectId },
  });
  keep(page, form, { projectId, people });
}

export async function connectPulse(page: Connecting, form: PulseForm): Promise<void> {
  const { wire, state } = page;
  const { url, token, projectId } = form;
  const personId = boxValue(wire, 'pulse-person');
  if (personId === '') return wire.app.toast('Choose a person first.', 'amber');
  await wire.api.post('/api/connections/pulse', { url, token, projectId, personId });
  state.form = null;
  state.tested.pulse = null;
  await readConnections(page);
  await wire.refresh();
}
