/** What an opened stage shows: purpose, facts, input, context and output. */
import type { TraceStage, TraceView } from '#contracts/api/trace.ts';
import { STAGES } from '../stages';
import { Facts } from './Facts';
import { Output } from './Output';

export function StageBody({ view, stage }: { view: TraceView; stage: TraceStage }) {
  const meta = STAGES[stage.id];
  const agents = [...new Set(stage.calls.map((call) => call.worker))];
  const live = stage.id === view.current && view.status === 'working';
  return (
    <div className="stage-body">
      <p className="does">{meta.does}</p>
      <dl className="facts">
        <dt>Started</dt>
        <dd>{stage.startedAt ? new Date(stage.startedAt).toLocaleTimeString() : 'Not started'}</dd>
        <dt>Agents</dt>
        <dd>{agents.join(', ') || 'None recorded'}</dd>
        <dt>Done when</dt>
        <dd>{meta.done}</dd>
      </dl>
      <Facts facts={stage.input} title="Input" />
      <Facts facts={stage.context} title="Context" />
      <Output live={live} runId={view.runId} stage={stage} />
    </div>
  );
}
