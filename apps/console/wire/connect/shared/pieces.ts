/** Small pieces of HTML that both connection panels are made of. */
import type { Choice, TestView } from '#contracts/api/connections.ts';
import { htmlEscape } from '../../words/escape.ts';

/** The two places of a side panel that a connection fills. */
export type Part = { body: string; foot: string };

export function lastTest(tested: TestView | null): string {
  if (tested === null) return '';
  const pill = tested.ok
    ? '<span class="pill ice">Works</span>'
    : '<span class="pill ember">Failed</span>';
  const more = tested.note === 'ok' ? '' : words(tested.note);
  return section('Last test', pill + more);
}

export const words = (text: string): string => `<p class="txt">${htmlEscape(text)}</p>`;

export const section = (title: string, body: string): string =>
  `<div class="sec"><div class="lab"><span>${htmlEscape(title)}</span></div>${body}</div>`;

export const button = (
  action: string,
  text: string,
  look: 'btn' | 'btn pri' = 'btn',
  label = text,
): string =>
  `<button type="button" class="${look}" data-do="${htmlEscape(action)}" ` +
  `aria-label="${htmlEscape(label)}">${htmlEscape(text)}</button>`;

export const link = (href: string, text: string): string =>
  `<a class="btn" href="${htmlEscape(href)}">${htmlEscape(text)}</a>`;

export const buttons = (...all: string[]): string =>
  all.length === 0 ? '' : `<div class="acts">${all.join('')}</div>`;

/** Pairs of a name and a value, as the console draws them everywhere. */
export const facts = (pairs: readonly (readonly [name: string, value: string])[]): string =>
  `<dl class="kv">${pairs.map(([name, value]) => `<dt>${htmlEscape(name)}</dt><dd>${htmlEscape(value)}</dd>`).join('')}</dl>`;

export const choice = (id: string, label: string, options: readonly Choice[]): string =>
  `<select class="note" id="${id}" aria-label="${htmlEscape(label)}" style="min-height:0">` +
  options
    .map(({ id, name }) => `<option value="${htmlEscape(id)}">${htmlEscape(name)}</option>`)
    .join('') +
  '</select>';
