/** Turns the server's runs into the shape the design's scripts draw. */
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { changedFiles } from '../plan-panel/diff.ts';
import { guard } from '../sign-in/guard.ts';
import { linesOf } from '../words/stream/lines.ts';
import type { ConsoleRun, Line, Stages } from '../words/types.ts';

/**
 * Server runs in the shape `app.js` draws. Only the selected run has a detail.
 * The detail is read after the list, so it wins: a run may have asked something in between.
 */
export function toConsoleRuns(
  all: RunSummary[],
  detail: RunDetail | null,
  stages: Stages,
): ConsoleRun[] {
  return all.map((run) => {
    const newer = detail?.id === run.id ? detail : null;
    return toRun(newer ?? run, shownId(run, all), newer, stages);
  });
}

function toRun(run: RunSummary, id: string, detail: RunDetail | null, stages: Stages): ConsoleRun {
  const started = detail?.stages.find((stage) => stage.startedAt)?.startedAt ?? run.updatedAt;
  const start = secondsAt(started);
  return {
    ...{ id, serverId: run.id, title: guard(run.title), type: run.type, repo: run.repo },
    who: guard(run.requester),
    pr: detail?.pullRequest?.number ?? 'not opened',
    start,
    plan: (detail?.plan?.steps ?? []).map(guard),
    vars: varsOf(run, id, detail),
    script: Object.values(stages).map((stage) => ({ stage: stage.id })),
    extra: detail ? linesOf(detail, stages, start).map(sealed) : [],
    stopped: run.status === 'failed' || run.status === 'stopped',
    taken: false,
    summary: run,
    detail,
  };
}

function secondsAt(time: string): number {
  return Date.parse(time) / 1000;
}

function varsOf(run: RunSummary, id: string, detail: RunDetail | null): ConsoleRun['vars'] {
  const [file = 'no file changed yet', file2 = file] = changedFiles(detail?.diff ?? '');
  return {
    symptom: guard(detail?.plan?.summary || run.title || id),
    branch: detail?.pullRequest?.url ?? 'no branch yet',
    ...{ file, file2, fn: '', helper: '' },
    testfile: detail?.tests[0]?.path ?? 'no test yet',
  };
}

function sealed(line: Line): Line {
  return { ...line, text: guard(line.text) };
}

/** Ticket ids read better than run ids. Only an older run of the same ticket gets a suffix. */
function shownId(run: RunSummary, all: RunSummary[]): string {
  const age = (one: RunSummary) => one.updatedAt + one.id;
  const newer = all.some((one) => one.ticketId === run.ticketId && age(one) > age(run));
  return newer ? `${run.ticketId}-${run.id.slice(0, 4)}` : run.ticketId;
}
