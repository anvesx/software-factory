/** What an admin sees in the people panel. */
import type { PersonEvent } from '#contracts/ports/accounts/people.ts';
import { htmlEscape } from '../words/escape.ts';
import type { Person } from './person-row.ts';
import { personRow, showDate } from './person-row.ts';
import { rolePicker } from './role-picker.ts';
import type { PeopleState } from './state.ts';
import { eventWords } from './words/event-words.ts';

export function peoplePanel(state: PeopleState): string {
  if (state.view === null) return '<p class="txt">Reading people…</p>';
  const { people } = state.view;
  const waiting = people.filter((person) => person.role === null);
  const withRole = people.filter((person) => person.role !== null);
  return (
    (waiting.length > 0 ? section('Waiting for a role', list(waiting, state)) : '') +
    section('People', list(withRole, state)) +
    section('Invite someone', invitation(state))
  );
}

const section = (title: string, body: string) =>
  `<div class="sec"><div class="lab"><span>${title}</span></div>${body}</div>`;

/** The picked person's settings open right under their own row. */
function list(people: readonly Person[], state: PeopleState): string {
  if (people.length === 0) return '<p class="txt">Nobody has a role yet.</p>';
  return people
    .map((person) => {
      const picked = person.id === state.picked;
      return personRow(person, picked) + (picked ? settings(person, state.history) : '');
    })
    .join('');
}

function settings(person: Person, history: readonly PersonEvent[] | null): string {
  const id = htmlEscape(person.id);
  const [action, words] = person.active ? ['poff', 'Switch off'] : ['pon', 'Switch on'];
  return (
    rolePicker(`prole:${id}`, person.role) +
    `<div class="acts"><button type="button" class="btn" data-do="${action}:${id}">${words}</button></div>` +
    `<ul class="feed">${(history ?? []).map(eventLine).join('')}</ul>`
  );
}

const eventLine = ({ at, by, note }: PersonEvent) =>
  `<li><small>${showDate(at)}</small><span>${htmlEscape(eventWords(note))}, by ${htmlEscape(by)}</span></li>`;

function invitation({ email, role }: PeopleState): string {
  return (
    `<input class="note" id="invite-email" type="email" value="${htmlEscape(email)}" ` +
    'placeholder="name@company.com" aria-label="Email address to invite">' +
    rolePicker('pinvrole', role) +
    '<div class="acts"><button type="button" class="btn pri" data-do="pinvite">Invite</button></div>'
  );
}
