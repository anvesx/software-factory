/** Every button of the two connection panels, by the name the page calls it with. */
import type { AppForm, TestView } from '#contracts/api/connections.ts';
import { showRefusal } from '../refusal.ts';
import { type Connecting, oneAtATime, readConnections } from './connecting.ts';
import { githubActions } from './github-actions.ts';
import { pulseActions } from './pulse-actions.ts';
import type { Service } from './state.ts';

type Parts = Connecting & { postForm: (form: AppForm) => void };

export function connectActions(page: Parts): Record<string, (arg: string) => void> {
  const { wire, state, redraw } = page;

  const read = () => readConnections(page).catch((error: unknown) => showRefusal(wire, error));

  const ask = (service: Service | null) => {
    state.asking = service;
    redraw();
  };

  const testNow = async (service: Service) => {
    state.tested[service] = await wire.api.post<TestView>(`/api/connections/${service}/test`);
    redraw();
  };

  const disconnect = async (service: Service) => {
    await wire.api.post(`/api/connections/${service}/drop`);
    state.asking = null;
    state.tested[service] = null;
    await readConnections(page);
    await wire.refresh();
  };

  return {
    ...pulseActions(page),
    ...githubActions(page),
    connections: () => void read(),
    ctest: whenService((service) => void oneAtATime(wire, () => testNow(service))),
    cdis: whenService(ask),
    cdisno: () => ask(null),
    cdisyes: whenService((service) => void oneAtATime(wire, () => disconnect(service))),
  };
}

/** A button names its service in the page's HTML, so the name is checked before it is used. */
const whenService = (act: (service: Service) => void) => (name: string) => {
  if (name === 'pulse' || name === 'github') act(name);
};
