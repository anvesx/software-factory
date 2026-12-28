/** State of the Pulse connect form. The token lives here only and is cleared on save or leave. */
'use client';
import type { ProjectsView, PulsePeopleView } from '#contracts/api/connections.ts';
import type { Form, PulseCall } from './usePulseCall';
import { usePulseCall } from './usePulseCall';

export function usePulseForm(urls: string[], saved: () => void) {
  const pulse = usePulseCall(() => blank(urls[0] ?? ''));
  const { url } = pulse.form;
  return {
    form: pulse.form,
    setUrl: (value: string) => pulse.reset(blank(value)),
    setToken: (value: string) => pulse.reset({ ...blank(url), token: value }),
    ...steps(pulse, saved),
  };
}

function blank(url: string): Form {
  return {
    url,
    token: '',
    projects: [],
    projectId: '',
    people: [],
    personId: '',
    busy: false,
    error: '',
  };
}

function steps({ form, patch, call, setForm }: PulseCall, saved: () => void) {
  const { url, token, projectId, personId } = form;
  return {
    loadProjects: () =>
      call<ProjectsView>('/pulse/projects', { url, token }, (a) =>
        patch({ projects: a.projects, projectId: '', people: [], personId: '' }),
      ),
    pickProject: (id: string) => {
      patch({ projectId: id, people: [], personId: '' });
      void call<PulsePeopleView>('/pulse/people', { url, token, projectId: id }, (a) =>
        patch({ people: a.people }),
      );
    },
    pickPerson: (id: string) => patch({ personId: id }),
    save: () =>
      call('/pulse', { url, token, projectId, personId }, () => {
        setForm(blank(url));
        saved();
      }),
  };
}
