/** Right-side plan document: its bar, the preview or source, and what waits on the chat box. */
'use client';
import { useRef, useState } from 'react';
import { mutate } from 'swr';
import { useSession } from '@/lib/session';
import { DocBar } from './bar/DocBar';
import { PlanDoc } from './PlanDoc';
import { ReviseButton } from './ReviseButton';
import type { Draft } from './usePlan';
import { useDrafts, usePlan } from './usePlan';

type Props = { add: (draft: Omit<Draft, 'id'>) => void; close: () => void; runId: string | null };

export function PlanPane({ add, close, runId }: Props) {
  const [source, setSource] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const { view } = useSession();
  const { drafts } = useDrafts(view?.me?.email, runId);
  const result = usePlan(runId, Boolean(runId));
  const plan = result.data;
  return (
    <aside className="rpane plan" aria-label="Plan">
      <DocBar body={body} close={close} plan={plan} source={source} setSource={setSource} />
      {!runId && <p className="empty pane-empty">This thread has no run, so it has no plan.</p>}
      {runId && !plan && !result.error && <p className="empty pane-empty">Loading plan…</p>}
      {!plan && result.error && <Failed error={result.error} retry={() => void result.mutate()} />}
      {plan && source && <pre className="md-source scroll">{plan.text}</pre>}
      {plan && !source && <PlanDoc add={add} body={body} drafts={drafts} plan={plan} />}
      {plan && (
        <ReviseButton
          key={plan.planHash}
          plan={plan}
          reload={() => Promise.all([result.mutate(), mutate(['trace', runId])])}
          unsent={drafts.length}
        />
      )}
      <Waiting count={drafts.length} show={close} />
    </aside>
  );
}

function Failed({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="pane-empty" role="alert">
      <p className="empty">The plan could not load. {error.message}</p>
      <button className="btn ghost sm" onClick={retry} type="button">
        Retry
      </button>
    </div>
  );
}

/** Shown on narrow screens only, where the pane covers the chat box. */
function Waiting({ count, show }: { count: number; show: () => void }) {
  if (!count) return null;
  return (
    <button className="pane-waiting" onClick={show} type="button">
      {count} waiting on the chat box. Show
    </button>
  );
}
