/** Who asked for the run, where it works and where it stands. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { TraceView } from '#contracts/api/trace.ts';
import { progress } from '@/components/trace/progress';
import { STAGES } from '@/components/trace/stages';
import { StatusDot } from '@/components/ui/StatusDot';

type Props = { run: RunDetail; trace: TraceView | undefined; elapsed: number };

export function Environment({ run, trace, elapsed }: Props) {
  const calls = trace?.stages.find((stage) => stage.id === trace.current)?.calls ?? [];
  const agents = [...new Set(calls.map((call) => call.worker))];
  const left = trace && progress(trace, elapsed)?.text;
  return (
    <section>
      <h4>Environment</h4>
      <dl className="facts">
        <dt>Ticket</dt>
        <dd>
          {run.ticketId}, {run.type}
        </dd>
        <dt>Repo</dt>
        <dd>{run.repo}</dd>
        <dt>Asked by</dt>
        <dd>{run.requester}</dd>
        <dt>Now</dt>
        <dd>
          <Now run={run} />
        </dd>
        {left && (
          <>
            <dt>Left</dt>
            <dd>{left}</dd>
          </>
        )}
        <dt>Agents</dt>
        <dd>{agents.join(', ') || 'None recorded at this stage'}</dd>
      </dl>
    </section>
  );
}

function Now({ run }: { run: RunDetail }) {
  return (
    <span className="now">
      <StatusDot status={run.status} />
      {STAGES[run.stage].name}, {run.status}
    </span>
  );
}
