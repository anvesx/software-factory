/** Text written by a ticket, a person or a model, made fit to show in a pull request. */
const EMAIL = /[^\s@`<>()]+@[^\s@`<>()]+\.[^\s@`<>()]+/g;
/** Takes no room on screen, and stops GitHub seeing a name, an issue or an address. */
const GAP = '\u200b';

/** The same text inside a table cell, where a bar would end the cell. */
export const cell = (text: string) => safe(text).replace(/\|/g, '\\|');

/** One line of plain text. Inline code stays code; all other markup is shown, not used. */
export function safe(text: string): string {
  const line = text.replace(EMAIL, '(email removed)').replace(/\s+/g, ' ').trim();
  const parts = line.split(/(`[^`]+`)/);
  return parts.map((part, at) => (at % 2 ? part : plain(part))).join('');
}

function plain(text: string): string {
  return text
    .replace(/[\\`*_[\]<>~&#]/g, '\\$&')
    .replace(/@(?=\w)/g, `@${GAP}`)
    .replace(/\\#(?=\d)/g, `\\#${GAP}`)
    .replace(/GH-(?=\d)/gi, `$&${GAP}`)
    .replace(/:\/\//g, `:${GAP}//`)
    .replace(/www\./gi, (www) => `${www.slice(0, 3)}${GAP}.`);
}

/** The same, without its last full stop, for a sentence that goes on or gets its own. */
export const clause = (text: string): string => safe(text.trim().replace(/\.+$/, ''));
