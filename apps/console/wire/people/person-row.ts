/** One line in the list of people: who they are, their role, and when they last signed in. */
import type { PeopleView } from '#contracts/api/people.ts';
import { htmlEscape } from '../words/escape.ts';

export type Person = PeopleView['people'][number];

export function personRow(person: Person, picked: boolean): string {
  const you = person.you ? ' <span class="pill ice">you</span>' : '';
  const off = person.active ? '' : ' <span class="pill ember">Switched off</span>';
  const role = person.role ? roleName(person.role) : 'No role';
  const seen = person.lastSignInAt ? showDate(person.lastSignInAt) : 'Never signed in';
  return (
    `<button type="button" class="lrow${picked ? ' on' : ''}" aria-expanded="${picked}" ` +
    `data-do="person:${htmlEscape(person.id)}"><i class="dot ${person.active ? 'ice' : ''}"></i>` +
    `<span class="tt"><b>${htmlEscape(person.name ?? person.email)}${you}${off}</b>` +
    `<small>${htmlEscape(person.email)}</small></span>` +
    `<span class="rt">${role}<br>${seen}</span></button>`
  );
}

export function showDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function roleName(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1);
}
