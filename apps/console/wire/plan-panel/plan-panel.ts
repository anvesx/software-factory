/** The whole plan in the side panel, with all the parts the card leaves out. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { AccountsApp } from '../panels/design-panels.ts';
import { safe } from '../words/rule.ts';

export function installPlanPanel(app: AccountsApp): void {
  app.panels.plan = () => ({
    icon: 'list',
    title: 'The whole plan',
    tag: app.cur()?.summary.ticketId ?? '',
    body: bodyOf(app.cur()?.detail ?? undefined, app.cur()?.summary.id),
  });
  app.DO.plan = () => {
    app.S.panel = { kind: 'plan' };
    app.paint();
  };
}

function bodyOf(run: RunDetail | undefined, id = ''): string {
  const plan = run?.plan;
  const background = run?.background;
  if (!plan) return '<p>There is no plan yet.</p>';
  const page = `/plan.html?run=${encodeURIComponent(id)}`;
  const parts = [`<p><a class="btn" href="${page}">Open the plan page</a></p>`];
  if (background) {
    parts.push(section('Goal', para(background.goal)));
    parts.push(section('Cause', para(background.cause)));
  }
  parts.push(section('What will change', para(plan.summary)));
  if (plan.steps.length > 0) parts.push(section('Steps', list(plan.steps)));
  if (plan.paths.length > 0) parts.push(section('Files that may change', list(plan.paths)));
  if (background && background.outOfScope.length > 0) {
    parts.push(section('Out of scope', list(background.outOfScope)));
  }
  for (const test of run.tests) parts.push(testSection(test));
  return parts.join('');
}

function para(text: string): string {
  return text ? `<p>${inline(text)}</p>` : '';
}

/** Every second piece is what stood between two backticks. A lone backtick stays as it is. */
function inline(text: string): string {
  return text
    .split(/`([^`]+)`/)
    .map((piece, i) => (i % 2 === 1 ? code(piece) : safe(piece)))
    .join('');
}

function code(piece: string): string {
  return piece.includes('\n') ? `<pre>${safe(piece)}</pre>` : `<code>${safe(piece)}</code>`;
}

function list(items: readonly string[]): string {
  return `<ol class="steps">${items.map((s) => `<li><span>${inline(s)}</span></li>`).join('')}</ol>`;
}

function section(title: string, body: string): string {
  return body
    ? `<div class="sec"><div class="lab"><span>${safe(title)}</span></div>${body}</div>`
    : '';
}

function testSection(test: RunDetail['tests'][number]): string {
  const hidden = test.set === 'hidden' ? '<p><small>Hidden from the builder</small></p>' : '';
  return section(
    'Test that must pass',
    `<p><code>${safe(test.path)}</code></p>${hidden}<pre>${safe(test.content)}</pre>`,
  );
}
