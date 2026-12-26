/** A change to approve: what the checks and reviewers said, and where to read it. */
import type { RunDetail } from '#contracts/api/console.ts';
import { type AppState, esc } from '../view.ts';
import { approval, gateCard } from './gate-card.ts';

function check({ name, passed, detail }: RunDetail['checks'][number]): string {
  const tone = passed ? 'ice' : 'ember';
  const word = passed ? 'passed' : 'failed';
  return `<li><i class="dot ${tone}"></i> ${esc(name)} ${word}: ${esc(detail)}</li>`;
}

function pullRequest(found: RunDetail['pullRequest']): string {
  if (!found) return '';
  const label = `Pull request #${esc(found.number)}`;
  // Escaping does not stop a javascript: address, so only web and file addresses become links.
  if (!/^(https?|file):/i.test(found.url)) return `<p>${label}</p>`;
  return `<p><a href="${esc(found.url)}" target="_blank" rel="noreferrer">${label}</a></p>`;
}

export function mergeGate(state: AppState, run: RunDetail): string {
  const findings = run.findings.map((text) => `<li>${esc(text)}</li>`).join('');
  const passed = run.checks.filter((c) => c.passed).length;
  const body =
    `<div class="lab">Checks · ${passed} of ${run.checks.length} passed</div><ul class="steps">${run.checks.map(check).join('')}</ul>` +
    `<div class="lab">Findings</div><ul class="steps">${findings || '<li>None</li>'}</ul>` +
    pullRequest(run.pullRequest) +
    approval(state, run, {
      action: 'approve-merge',
      value: run.patchId,
      label: 'Approve this change',
    });
  return gateCard('merge gate', run.title, body);
}
