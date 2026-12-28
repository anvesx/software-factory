/** A real run rendered in the design's compact task-row shape. */
'use client';
import type { RunSummary } from '#contracts/api/console.ts';
import { CONSOLE_STAGES } from '#contracts/api/console.ts';
import { STAGES } from '@/components/trace/stages';
import { StatusDot } from '@/components/ui/StatusDot';
import { useOpenRun } from './useOpenRun';

export function RunRow({ run }: { run: RunSummary }) {
  const { open, busy, refused } = useOpenRun(run.id);
  const done = run.status === 'done' ? CONSOLE_STAGES.length : CONSOLE_STAGES.indexOf(run.stage);
  const percent = (Math.max(0, done) / CONSOLE_STAGES.length) * 100;
  const where = run.status === 'stopped' ? 'Stopped' : STAGES[run.stage].name;
  return (
    <li className="card-row">
      <StatusDot status={run.status} />
      <button className="grow linkish" disabled={busy} onClick={() => void open()} type="button">
        <b>{run.title}</b>
        <small>{`${run.ticketId} · ${run.repo} · ${where}`}</small>
        {refused && <small role="alert">{refused}</small>}
      </button>
      <span className="progress" role="img" aria-label={`${Math.round(percent)}% complete`}>
        <i style={{ width: `${percent}%` }} />
      </span>
    </li>
  );
}
