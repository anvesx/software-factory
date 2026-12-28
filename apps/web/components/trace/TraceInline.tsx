/** The stage-by-stage trace of a run, inside the thread. */
'use client';
import { useState } from 'react';
import type { TraceView } from '#contracts/api/trace.ts';
import { useFactory } from '@/components/admin/factory/useFactory';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { useStageFocus } from './focus';
import { headline, isLive, mmss, reachedStages, secondsOf } from './headline';
import { LoadError } from './LoadError';
import { StageItem } from './stage/StageItem';
import { useElapsed, useTrace } from './useTrace';

export function TraceInline({ runId }: { runId: string }) {
  return <Loaded key={runId} runId={runId} />;
}

function Loaded({ runId }: { runId: string }) {
  const { data, error, mutate } = useTrace(runId);
  if (!data && !error) return <p className="hint">Loading stages…</p>;
  return (
    <>
      {error && <LoadError retry={() => void mutate()} text="The trace could not load." />}
      {data && <Card view={data} />}
    </>
  );
}

function Card({ view }: { view: TraceView }) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? isLive(view.status);
  const { focus, shown } = useStageFocus(view.runId, () => setChosen(true));
  const elapsed = useElapsed(view.now, ['working', 'waiting'].includes(view.status));
  const stopped = useFactory().data?.stopped === true;
  return (
    <section className={cx('trace', open && 'open')}>
      <Head {...{ elapsed, open, stopped, view }} toggle={() => setChosen(!open)} />
      {open && (
        <ol className="stages">
          {reachedStages(view).map((stage) => (
            <StageItem
              elapsed={elapsed}
              key={stage.id}
              shown={focus === stage.id ? shown : null}
              stage={stage}
              stopped={stopped}
              view={view}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

type HeadProps = {
  view: TraceView;
  elapsed: number;
  open: boolean;
  stopped: boolean;
  toggle: () => void;
};

function Head({ view, elapsed, open, stopped, toggle }: HeadProps) {
  const idle = stopped && view.status === 'working';
  // Every stage, not only those reached: a run sent back keeps the time it spent further on.
  const total = view.stages.reduce((sum, one) => sum + secondsOf(view, one, elapsed), 0);
  return (
    <button aria-expanded={open} className="trace-head" onClick={toggle} type="button">
      <span className={cx('spark', view.status === 'working' && !stopped && 'live')}>
        <Icon name="sparkle" size="sm" />
      </span>
      <span className="grow">{idle ? 'The factory is stopped' : headline(view)}</span>
      <span className="time">{mmss(total)}</span>
      <Icon name={open ? 'down' : 'right'} size="sm" />
    </button>
  );
}
