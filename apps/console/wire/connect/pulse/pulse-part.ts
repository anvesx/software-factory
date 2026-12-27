/** The Pulse panel: not connected, being connected, or connected. */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Part } from '../shared/pieces.ts';
import { button, buttons, facts, lastTest, section, words } from '../shared/pieces.ts';
import type { ConnectState } from '../shared/state.ts';
import { assignmentList } from './assignment-list.ts';
import { pulseForm } from './pulse-form.ts';

export function pulsePart(state: ConnectState): Part {
  if (state.view === null) return { body: words('Reading your Pulse connection…'), foot: '' };
  // The form comes first, because a connected person can open it to change the connection.
  if (state.form !== null) return pulseForm(state.form, state.view.pulseUrls);
  if (state.view.pulse === null) return NOT_CONNECTED;
  return connected(state.view.pulse, state.view, state);
}

const NOT_CONNECTED: Part = {
  body: words('Pulse is not connected. Once it is, a card assigned to you starts a run.'),
  foot: buttons(button('cform', 'Connect Pulse', 'btn pri')),
};

function connected(
  pulse: NonNullable<ConnectionsView['pulse']>,
  { assignments }: ConnectionsView,
  { tested }: ConnectState,
): Part {
  const connection = facts([
    ['Project', pulse.projectName],
    ['Person', pulse.personName],
    ['Address', pulse.url],
  ]);
  return {
    body:
      section('Connection', connection) +
      lastTest(tested.pulse) +
      section('Cards assigned to you', assignmentList(assignments)),
    foot: buttons(
      button('ctest:pulse', 'Test'),
      button('cform', 'Change'),
      button('cdis:pulse', 'Disconnect'),
    ),
  };
}
