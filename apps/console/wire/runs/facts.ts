/** Collects what the wording rules may say about the selected run. */
import { changedFiles, changedLines } from '../plan-panel/diff.ts';
import type { ConsoleRun } from '../words/types.ts';

/** What the page may say about the selected run, all of it from the server. */
export type Facts = {
  id: string;
  failed: boolean;
  /** Ids, as shown, of every run that failed rather than being stopped by a person. */
  failedIds: string[];
  /** The factory paused the run itself, because a step broke. */
  pausedByFactory: boolean;
  steps: number;
  /** Files the diff touches or, before there is a diff, the ones the plan names. */
  files: string[];
  /** Only files the diff really touches. */
  changed: string[];
  lines: number;
  checks: { name: string; passed: boolean }[];
  /** Ids, as shown, of every run whose agent asked a person something. */
  questionIds: string[];
};

export function factsOf(run: ConsoleRun | undefined, all: ConsoleRun[]): Facts {
  const detail = run?.detail;
  const diff = detail?.diff ?? '';
  const changed = changedFiles(diff);
  return {
    id: run?.id ?? '',
    failed: run?.summary.status === 'failed',
    failedIds: all.filter((one) => one.summary.status === 'failed').map((one) => one.id),
    pausedByFactory:
      run?.summary.status === 'paused' && detail?.history.at(-1)?.actor === 'factory',
    steps: detail?.plan?.steps.length ?? 0,
    files: changed.length > 0 ? changed : (detail?.plan?.paths ?? []),
    changed,
    lines: changedLines(diff),
    checks: detail?.checks ?? [],
    questionIds: all.filter((one) => one.summary.waitingFor === 'answer').map((one) => one.id),
  };
}
