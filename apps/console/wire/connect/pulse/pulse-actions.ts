/** The buttons of the Pulse form. */
import type { Connecting } from '../shared/connecting.ts';
import { oneAtATime } from '../shared/connecting.ts';
import type { PulseForm } from '../shared/state.ts';
import { connectPulse, readPeople, readProjects } from './steps/form-steps.ts';

type Actions = Record<string, (arg: string) => void>;
type Step = (page: Connecting, form: PulseForm) => Promise<void>;

export function pulseActions(page: Connecting): Actions {
  const { state, redraw } = page;

  /** Runs one step of the open form. */
  const step = (work: Step) => () =>
    void oneAtATime(page, async () => {
      if (state.form !== null) await work(page, state.form);
    });

  const openForm = () => {
    const url = state.view?.pulseUrls[0] ?? '';
    state.form = { url, token: '', projects: null, projectId: '', people: null };
    redraw();
  };

  const closeForm = () => {
    state.form = null;
    redraw();
  };

  return {
    ...{ cform: openForm, ccancel: closeForm },
    ...{ cprojects: step(readProjects), cpeople: step(readPeople), cpulse: step(connectPulse) },
  };
}
