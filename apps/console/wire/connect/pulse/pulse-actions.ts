/** The buttons of the Pulse form. */
import type { ProjectsView, PulsePeopleView } from '#contracts/api/connections.ts';
import type { Connecting } from '../shared/connecting.ts';
import { boxValue, oneAtATime, readConnections } from '../shared/connecting.ts';
import type { PulseForm } from '../shared/state.ts';

type Actions = Record<string, (arg: string) => void>;

export function pulseActions(page: Connecting): Actions {
  const { wire, state, redraw } = page;

  /** Runs one step of the open form. */
  const step = (work: (form: PulseForm) => Promise<void>) => () =>
    void oneAtATime(page, async () => {
      if (state.form !== null) await work(state.form);
    });

  /** An answer for a form that was closed meanwhile is dropped. */
  const keep = (form: PulseForm, answer: Partial<PulseForm>) => {
    if (state.form !== form) return;
    Object.assign(form, answer);
    redraw();
  };

  const openForm = () => {
    const url = state.view?.pulseUrls[0] ?? '';
    state.form = { url, token: '', projects: null, projectId: '', people: null };
    redraw();
  };

  const closeForm = () => {
    state.form = null;
    redraw();
  };

  const readProjects = async (form: PulseForm) => {
    const token = boxValue(wire, 'pulse-token');
    const url = boxValue(wire, 'pulse-url') || form.url;
    if (token === '') return wire.app.toast('Enter a token first.', 'amber');
    emptyTokenBox();
    const { projects } = await wire.api.post<ProjectsView>('/api/connections/pulse/projects', {
      ...{ url, token },
    });
    keep(form, { url, token, projects });
  };

  const emptyTokenBox = () => {
    const box = wire.app.$('pulse-token') as HTMLInputElement | null;
    if (box) box.value = '';
  };

  const readPeople = async (form: PulseForm) => {
    const projectId = boxValue(wire, 'pulse-project');
    if (projectId === '') return wire.app.toast('Choose a project first.', 'amber');
    const { url, token } = form;
    const { people } = await wire.api.post<PulsePeopleView>('/api/connections/pulse/people', {
      ...{ url, token, projectId },
    });
    keep(form, { projectId, people });
  };

  const connect = async ({ url, token, projectId }: PulseForm) => {
    const personId = boxValue(wire, 'pulse-person');
    if (personId === '') return wire.app.toast('Choose a person first.', 'amber');
    await wire.api.post('/api/connections/pulse', { url, token, projectId, personId });
    state.form = null;
    state.tested.pulse = null;
    await readConnections(page);
    await wire.refresh();
  };

  return {
    ...{ cform: openForm, ccancel: closeForm },
    ...{ cprojects: step(readProjects), cpeople: step(readPeople), cpulse: step(connect) },
  };
}
