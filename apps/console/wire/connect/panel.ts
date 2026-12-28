/** The side panel of one connection: Pulse or GitHub. */
import { githubPart } from './github/github-part.ts';
import { pulsePart } from './pulse/pulse-part.ts';
import type { Part } from './shared/pieces.ts';
import { button, buttons, words } from './shared/pieces.ts';
import type { ConnectState, Service } from './shared/state.ts';

type Panel = Part & { icon: string; title: string; tag: string };

const PANELS = {
  pulse: { icon: 'inbox', title: 'Tracker', tag: 'Pulse', part: pulsePart },
  github: { icon: 'code', title: 'Code host', tag: 'GitHub', part: githubPart },
};

export function connectPanel(service: Service, state: ConnectState): Panel {
  const { part, ...names } = PANELS[service];
  const asking = state.asking === service;
  return { ...names, ...(asking ? disconnectQuestion(service, names.tag) : part(state)) };
}

const disconnectQuestion = (service: Service, name: string): Part => ({
  body: words(`Disconnect ${name}?`) + words(disconnectEffect(service)),
  foot: buttons(button(`cdisyes:${service}`, 'Disconnect', 'btn pri'), button('cdisno', 'Keep it')),
});

const disconnectEffect = (service: Service): string =>
  service === 'github'
    ? 'All repositories are forgotten. New runs cannot start until you connect one again.'
    : 'New runs cannot start until you connect it again.';
