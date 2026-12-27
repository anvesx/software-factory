/** The three steps that connect Pulse: the token, the project, the person. */
import type { Choice } from '#contracts/api/connections.ts';
import { htmlEscape } from '../../words/escape.ts';
import type { Part } from '../shared/pieces.ts';
import { button, buttons, choice, words } from '../shared/pieces.ts';
import type { PulseForm } from '../shared/state.ts';

const TITLES = ['Token', 'Project', 'Person'];

export function pulseForm(form: PulseForm, urls: readonly string[]): Part {
  const current = currentStep(form);
  const steps = TITLES.map((title, index) => {
    if (index < current) return step('done', title, '');
    if (index > current) return step('todo', title, '');
    return step('cur', title, controls(form, urls));
  });
  return {
    body: `<div class="flowsteps">${steps.join('')}</div>`,
    foot: buttons(button('ccancel', 'Cancel')),
  };
}

function currentStep({ projects, people }: PulseForm): number {
  if (projects === null) return 0;
  return people === null ? 1 : 2;
}

const step = (state: 'done' | 'cur' | 'todo', title: string, body: string) =>
  `<div class="fs ${state}"><strong>${title}</strong>${body}</div>`;

function controls({ projects, people }: PulseForm, urls: readonly string[]): string {
  if (projects === null) return tokenStep(urls);
  if (people === null) {
    return pick('pulse-project', projects, 'This token sees no projects.', [
      'cpeople',
      'Choose project',
    ]);
  }
  return pick('pulse-person', people, 'Nobody is in this project yet.', [
    'cpulse',
    'Connect Pulse',
  ]);
}

const tokenStep = (urls: readonly string[]) =>
  address(urls) +
  '<input class="note" id="pulse-token" type="password" autocomplete="off" ' +
  'placeholder="Pulse token" aria-label="Pulse token" style="min-height:0">' +
  buttons(button('cprojects', 'Continue', 'btn pri'));

/** One address is a fact, several are a choice. */
function address(urls: readonly string[]): string {
  if (urls.length > 1) {
    const options = urls.map((url) => ({ id: url, name: url }));
    return choice('pulse-url', 'Pulse address', options);
  }
  return `<p class="txt">${htmlEscape(urls[0] ?? '')}</p>`;
}

function pick(
  id: string,
  options: readonly Choice[],
  whenEmpty: string,
  [action, text]: [action: string, text: string],
): string {
  if (options.length === 0) return words(whenEmpty);
  return choice(id, text, options) + buttons(button(action, text, 'btn pri'));
}
