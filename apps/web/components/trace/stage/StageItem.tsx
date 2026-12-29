/** One stage card: closed until asked, highlighted with a progress bar while current. */
'use client';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { TraceStage, TraceView } from '#contracts/api/trace.ts';
import { PlanFile } from '@/components/plan/PlanFile';
import { cx } from '@/components/ui/cx';
import { isLive, STATE_WORD, stateOf } from '../headline';
import { progress } from '../progress';
import { STAGES } from '../stages';
import { StageBar } from './StageBar';
import { StageBody } from './StageBody';
import { StageHead } from './StageHead';

type Props = {
  view: TraceView;
  stage: TraceStage;
  elapsed: number;
  stopped: boolean;
  shown: (() => void) | null;
};

export function StageItem({ view, stage, elapsed, stopped, shown }: Props) {
  const [open, setOpen] = useState(false);
  const item = useReveal(shown, () => setOpen(true));
  const current = stage.id === view.current && isLive(view.status);
  const state = stateOf(view, stage);
  const bar = current && !stopped ? progress(view, elapsed) : null;
  return (
    <li className={cx('stage', state, current && 'current')} ref={item}>
      <StageHead
        bar={bar}
        current={current}
        elapsed={elapsed}
        open={open}
        stage={stage}
        toggle={() => setOpen(!open)}
        view={view}
        word={stopped && state === 'working' ? 'Not running' : STATE_WORD[state]}
      />
      {bar && <StageBar bar={bar} name={STAGES[stage.id].name} />}
      <PlanFile runId={view.runId} stage={stage.id} />
      {open && <StageBody stage={stage} view={view} />}
    </li>
  );
}

/** Opens the card and scrolls to it when the details pane asks. */
function useReveal(shown: Props['shown'], open: () => void) {
  const item = useRef<HTMLLIElement>(null);
  const reveal = useEffectEvent(() => {
    if (!shown) return;
    open();
    item.current?.scrollIntoView({ block: 'start' });
    // Tells the thread's stick-to-bottom scroller now, before it snaps back.
    item.current?.closest('.d-scroll')?.dispatchEvent(new Event('scroll'));
    shown();
  });
  const asked = shown !== null;
  useEffect(() => {
    if (asked) reveal();
  }, [asked]);
  return item;
}
