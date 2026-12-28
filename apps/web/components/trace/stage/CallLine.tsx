/** One persisted agent call. Its prompt is fetched only on a click. */
import type { TraceCall } from '#contracts/api/trace.ts';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { mmss } from '../headline';
import { PromptViewer } from './PromptViewer';

type Props = { call: TraceCall; runId: string; since: string | null };

export function CallLine({ call, runId, since }: Props) {
  const took = call.tookMs === null ? 'Duration unavailable' : `${call.tookMs} ms`;
  const offset = since ? (Date.parse(call.at) - Date.parse(since)) / 1000 : null;
  return (
    <div className={cx('line', call.failed ? 'fail' : 'note')}>
      <span className="k">
        <Icon name={call.failed ? 'x' : 'terminal'} size="sm" />
      </span>
      <div>
        <p>
          <b>{call.worker}</b> <span className="kw">{call.failed ? 'Failed' : 'Completed'}</span>{' '}
          {call.models.join(', ') || 'No model'} · {took}
        </p>
        {call.prompt === 'readable' && <PromptViewer callId={call.id} runId={runId} />}
      </div>
      {offset !== null && <time dateTime={call.at}>+{mmss(offset)}</time>}
    </div>
  );
}
