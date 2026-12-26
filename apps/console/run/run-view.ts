/** One run in full. */
import type { View } from '../view.ts';
import { checksPanel, findingsPanel } from './checks.ts';
import { diffPanel } from './diff.ts';
import { head } from './head.ts';
import { historyPanel } from './history.ts';
import { pullRequestPanel } from './pull-request.ts';
import { stageStrip } from './stage-strip.ts';

export const makeRunView =
  (now: () => Date): View =>
  ({ selected: run, allowed }) => {
    if (!run) return '';
    const at = now();
    return [
      head(run, allowed, at),
      stageStrip(run),
      checksPanel(run.checks),
      findingsPanel(run.findings),
      pullRequestPanel(run.pullRequest),
      historyPanel(run.history, at),
      diffPanel(run.diff),
    ].join('');
  };

// The one wall-clock read; tests pass their own clock in.
export const runView: View = makeRunView(() => new Date());
