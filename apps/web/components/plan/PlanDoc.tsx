/** The rendered plan, with the Comment button on a selection and the form under it. */
'use client';
import type { RefObject } from 'react';
import { useMemo, useState } from 'react';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { Icon } from '@/components/ui/Icon';
import { CommentForm } from './CommentForm';
import { PlanArticle } from './PlanArticle';
import type { Draft } from './usePlan';
import type { Pick } from './useSelection';
import { useSelection } from './useSelection';

type Props = {
  add: (draft: Omit<Draft, 'id'>) => void;
  body: RefObject<HTMLDivElement | null>;
  drafts: Draft[];
  plan: PlanTalk;
};

type Writing = Pick & { planHash: string };

export function PlanDoc({ add, body, drafts, plan }: Props) {
  const [pick, setPick] = useSelection(body, plan.title);
  const [writing, setWriting] = useState<Writing | null>(null);
  const marks = useMemo(
    () =>
      [...drafts, ...(writing ? [writing] : [])].flatMap((draft) =>
        draft.at && draft.planHash === plan.planHash ? [draft.at] : [],
      ),
    [drafts, writing, plan.planHash],
  );
  const start = (picked: Pick) => {
    setWriting({ ...picked, planHash: plan.planHash });
    setPick(null);
    window.getSelection()?.removeAllRanges();
  };
  const save = (text: string) => {
    if (!writing) return;
    const { quote, section, at, planHash } = writing;
    add({ quote, section, at, planHash, text });
    setWriting(null);
  };
  return (
    <div className="plan-main">
      <div className="doc scroll" ref={body}>
        <PlanArticle marks={marks} text={plan.text} />
        {plan.open && pick && !writing && <PickButton pick={pick} start={start} />}
      </div>
      {writing && (
        <CommentForm
          close={() => setWriting(null)}
          maySend={plan.may.talk}
          quote={writing.quote}
          save={save}
        />
      )}
    </div>
  );
}

function PickButton({ pick, start }: { pick: Pick; start: (pick: Pick) => void }) {
  return (
    <button
      className="pick"
      style={{ top: pick.top, left: pick.left }}
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => start(pick)}
      type="button"
    >
      <Icon name="chat" size="sm" />
      <span>Comment</span>
    </button>
  );
}
