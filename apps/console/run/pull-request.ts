/** The pull request. It links only to web and file addresses. */
import type { RunDetail } from '#contracts/api/console.ts';
import { esc } from '../view.ts';
import { ic } from './icons.ts';
import { section } from './section.ts';

const SAFE = ['http:', 'https:', 'file:'];

function content(pull: RunDetail['pullRequest']): string {
  if (!pull) return '<p class="txt">No pull request yet.</p>';
  const label = `Pull request #${esc(pull.number)}`;
  const safe = SAFE.includes(URL.parse(pull.url)?.protocol ?? '');
  if (!safe) return `<p class="txt">${label}</p>`;
  return `<a class="btn" href="${esc(pull.url)}" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${ic('link', 13)}${label}</a>`;
}

export const pullRequestPanel = (pull: RunDetail['pullRequest']): string =>
  section('Pull request', content(pull));
