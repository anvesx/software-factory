/** Every button of the two connection panels, by the name the page calls it with. */
import type { AppForm, TestView } from '#contracts/api/connections.ts';
import { githubActions } from './github/github-actions.ts';
import { pulseActions } from './pulse/pulse-actions.ts';
import type { Connecting } from './shared/connecting.ts';
import { oneAtATime, readConnections, readUnlessPressed } from './shared/connecting.ts';
import type { Service } from './shared/state.ts';

type Parts = Connecting & { postForm: (form: AppForm) => void };

export function connectActions(page: Parts): Record<string, (arg: string) => void> {
  const { wire, state, redraw } = page;

  const ask = (service: Service | null) => {
    state.asking = service;
    redraw();
  };

  const testPulse = async () => {
    state.tested.pulse = await wire.api.post<TestView>('/api/connections/pulse/test');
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
    connections: () => void readUnlessPressed(page),
    ctest: whenPulse(() => void oneAtATime(page, testPulse)),
    cdis: whenService(ask),
    cdisno: () => ask(null),
    cdisyes: whenService((service) => void oneAtATime(page, () => disconnect(service))),
  };
}

/** A button names its service in the page's HTML, so the name is checked before it is used. */
const whenService = (act: (service: Service) => void) => (name: string) => {
  if (name === 'pulse' || name === 'github') act(name);
};

const whenPulse = (act: () => void) => (name: string) => {
  if (name === 'pulse') act();
};
