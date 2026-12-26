/** The machine checks and the review findings. */
import type { CheckResult } from '#contracts/handoff/evidence.ts';
import { esc } from '../view.ts';
import { section } from './section.ts';

function row(tone: string, body: string): string {
  return `<div class="prow" style="grid-template-columns:14px 1fr"><i class="dot ${tone}"></i><div class="pt">${body}</div></div>`;
}

function check({ name, passed, detail }: CheckResult): string {
  const tone = passed ? 'ice' : 'ember';
  const word = passed ? 'Passed' : 'Failed';
  return row(
    tone,
    `<strong>${esc(name)} <span class="pill ${tone}">${word}</span></strong><p>${esc(detail)}</p>`,
  );
}

export const checksPanel = (checks: CheckResult[]): string =>
  section('Checks', checks.map(check).join('') || '<p class="txt">No checks yet.</p>');

export const findingsPanel = (findings: string[]): string =>
  section(
    'Review findings',
    findings.map((text) => row('amber', `<p>${esc(text)}</p>`)).join('') ||
      '<p class="txt">No findings.</p>',
  );
