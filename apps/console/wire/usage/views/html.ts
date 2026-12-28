/** The small pieces every part of the Usage screen is written with. */
import { guard } from '../../sign-in/guard.ts';
import { htmlEscape } from '../../words/escape.ts';

/** Words from the server: shown as written, never as HTML, and left alone by the wording rules. */
export const said = (text: string) => htmlEscape(guard(text));

export const section = (title: string, body: string) =>
  `<div class="sec"><div class="lab"><span>${title}</span></div>${body}</div>`;

export const button = (action: string, words: string) =>
  `<button type="button" class="btn" data-do="${htmlEscape(action)}">${words}</button>`;

export type Column = { title: string; isNumber?: boolean };

/** A table that scrolls sideways inside its own box, which the keyboard can reach. */
export function table(name: string, columns: readonly Column[], rows: string): string {
  const heads = columns
    .map((one) => `<th scope="col"${one.isNumber ? ' class="num"' : ''}>${one.title}</th>`)
    .join('');
  return (
    `<div class="scroll" role="region" aria-label="${name}" tabindex="0">` +
    `<table><thead><tr>${heads}</tr></thead><tbody>${rows}</tbody></table></div>`
  );
}

export const cell = (body: string) => `<td>${body}</td>`;

/** Sealed, because the design's wording rules would rewrite any price as not measured. */
export const numberCell = (figure: string) => `<td class="num">${guard(figure)}</td>`;
