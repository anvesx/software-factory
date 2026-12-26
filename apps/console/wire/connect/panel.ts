/** The side panel of one connection: Pulse or GitHub. */
import { githubPart } from './github-part.ts';
import { button, buttons, type Part, words } from './pieces.ts';
import { pulsePart } from './pulse-part.ts';
import type { ConnectState, Service } from './state.ts';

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
  body: words(`Disconnect ${name}?`) + words('New runs cannot start until you connect it again.'),
  foot: buttons(button(`cdisyes:${service}`, 'Disconnect', 'btn pri'), button('cdisno', 'Keep it')),
});
