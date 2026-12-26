/** The change itself: added and removed lines coloured, cut after 400 lines. */
import { esc } from '../view.ts';
import { section } from './section.ts';

const LIMIT = 400;
const HEADER = /^(\+\+\+|---) (a\/|b\/|\/dev\/null)/;

// The design has no diff styles, so the colours are set here from its own tokens.
function line(text: string): string {
  if (HEADER.test(text)) return esc(text);
  if (text.startsWith('+'))
    return `<span class="add" style="color:var(--ice2)">${esc(text)}</span>`;
  if (text.startsWith('-'))
    return `<span class="del" style="color:var(--ember)">${esc(text)}</span>`;
  return esc(text);
}

export function diffPanel(diff: string): string {
  if (!diff) return section('Diff', '<p class="txt">No changes yet.</p>');
  const lines = diff.replace(/\n$/, '').split('\n');
  const rest = lines.length - LIMIT;
  const more = rest > 0 ? `<p class="why">${rest} more ${rest === 1 ? 'line' : 'lines'}</p>` : '';
  const shown = lines.slice(0, LIMIT).map(line).join('\n');
  return section('Diff', `<pre class="diff" style="overflow-x:auto">${shown}</pre>${more}`);
}
