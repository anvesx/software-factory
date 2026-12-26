// The markup the shell owns: the bar at the top, and which views go under it.
import { type AppState, esc, type View } from '../view.ts';
import { icon } from './icons.ts';

export type Views = { signIn: View; tickets: View; runs: View; run: View; decide: View };

export function screenHtml(state: AppState, views: Views): string {
  if (!state.me) return views.signIn(state);
  if (state.screen === 'tickets') return views.tickets(state);
  if (!state.selected) return views.runs(state);
  return `<div class="split"><div>${views.runs(state)}</div>
    <div>${views.run(state)}${views.decide(state)}</div></div>`;
}

const tab = (state: AppState, screen: 'runs' | 'tickets', label: string) => {
  const on = state.screen === screen;
  return `<button type="button" class="nb${on ? ' on' : ''}" data-do="go" data-value="${screen}"
    ${on ? 'aria-current="page"' : ''}>${icon(screen)}<span>${label}</span></button>`;
};

export function navHtml(state: AppState): string {
  const { me } = state;
  if (!me) return '';
  const initials = me.name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2);
  return `<span class="mark" title="Factory console">${icon('logo', 18)}</span>
    ${tab(state, 'runs', 'Runs')}${tab(state, 'tickets', 'Tickets')}<i class="sep"></i>
    <span class="who"><i class="av" aria-hidden="true">${esc(initials.toUpperCase())}</i>
      <span><b>${esc(me.name)}</b> <small>${esc(me.role)}</small></span></span>
    <button type="button" class="nb" data-do="sign-out">${icon('out')}<span>Sign out</span></button>`;
}
