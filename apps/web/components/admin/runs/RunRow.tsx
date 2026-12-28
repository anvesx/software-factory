/** One run in the list: its state, progress and the controls the person may use. */
'use client';
import type { Action } from '#contracts/api/actions.ts';
import type { RunSummary } from '#contracts/api/console.ts';
import { useOpenRun } from '@/components/tasks/useOpenRun';
import { STAGES } from '@/components/trace/stages';
import { StatusDot } from '@/components/ui/StatusDot';
import { canPause, canResume, canStop, reviewAction } from './buttons';

const stages = Object.keys(STAGES);

type Props = {
  run: RunSummary;
  allowed: Action[];
  busy: boolean;
  onControl: (run: RunSummary, name: 'pause' | 'resume' | 'stop') => void;
  onStop: (run: RunSummary) => void;
  onReview: (run: RunSummary) => void;
};

export function RunRow(props: Props) {
  const { run } = props;
  const progress = Math.max(0, stages.indexOf(run.stage)) / (stages.length - 1);
  return (
    <li className="card-row">
      <StatusDot status={run.status} />
      <RunLink run={run} />
      <span className="progress">
        <i style={{ width: `${progress * 100}%` }} />
      </span>
      <RowActions {...props} />
    </li>
  );
}

function RowActions({ run, allowed, busy, onControl, onStop, onReview }: Props) {
  const button = (label: string, press: () => void, look = 'outline') => (
    <button className={`btn ${look} sm`} disabled={busy} onClick={press} type="button">
      {label}
    </button>
  );
  return (
    <span className="row-actions">
      {reviewAction(run, allowed) && button('Review', () => onReview(run))}
      {canPause(run, allowed) && button('Pause', () => onControl(run, 'pause'))}
      {canResume(run, allowed) && button('Resume', () => onControl(run, 'resume'))}
      {canStop(run, allowed) && button('Stop', () => onStop(run), 'danger')}
    </span>
  );
}

function RunLink({ run }: { run: RunSummary }) {
  const { open, busy, refused } = useOpenRun(run.id);
  return (
    <button className="grow linkish" disabled={busy} onClick={() => void open()} type="button">
      <b>{run.title}</b>
      <small>{`${run.ticketId} · ${run.repo} · ${STAGES[run.stage].name}`}</small>
      {refused && <small role="alert">{refused}</small>}
    </button>
  );
}
