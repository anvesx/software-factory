/** A stage's output: recorded results, then one line per agent call. */
import type { TraceStage } from '#contracts/api/trace.ts';
import { Icon } from '@/components/ui/Icon';
import { CallLine } from './CallLine';
import { factRows } from './Facts';
import { Typed } from './Typed';

export function Output({ stage, runId, live }: Props) {
  const rows = factRows(stage.output);
  return (
    <div className="output">
      <h4>Output</h4>
      {rows.map((row) => (
        <div className="line note" key={row.key}>
          <span className="k">
            <Icon name="info" size="sm" />
          </span>
          <p dir="auto" style={{ overflowWrap: 'anywhere' }}>
            <b>{row.label}</b> {live ? <Typed text={row.value} /> : row.value}
          </p>
        </div>
      ))}
      {stage.calls.map((call) => (
        <CallLine call={call} key={call.id} runId={runId} since={stage.startedAt} />
      ))}
      {live && <Pending />}
      {!live && rows.length + stage.calls.length === 0 && <p className="hint">No output yet.</p>}
    </div>
  );
}

type Props = { stage: TraceStage; runId: string; live: boolean };

function Pending() {
  return (
    <div className="line pending">
      <span className="k">
        <i className="pulse" />
      </span>
      <p>Working…</p>
    </div>
  );
}
