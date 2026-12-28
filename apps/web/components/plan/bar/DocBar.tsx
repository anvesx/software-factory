/** Plan pane header: file name, preview or source, copy, outline and close. */
'use client';
import type { RefObject } from 'react';
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { Copy } from './Copy';
import { Outline } from './Outline';

type Props = {
  body: RefObject<HTMLDivElement | null>;
  close: () => void;
  plan?: PlanTalk;
  source: boolean;
  setSource: (source: boolean) => void;
};

export function DocBar({ body, close, plan, source, setSource }: Props) {
  return (
    <header className="doc-bar">
      <span className="doc-name">{plan ? `${plan.ticketId}-plan.md` : 'plan.md'}</span>
      {plan && (
        <>
          <Views source={source} setSource={setSource} />
          <Copy text={plan.text} />
          <i className="rule" />
          {!source && /^#{1,3} /m.test(plan.text) && <Outline body={body} />}
        </>
      )}
      <button
        className="icon-btn sm"
        aria-label="Close plan"
        title="Close"
        onClick={close}
        type="button"
      >
        <Icon name="x" size="sm" />
      </button>
    </header>
  );
}

const VIEWS = [
  { icon: 'eye', label: 'Preview', raw: false },
  { icon: 'code', label: 'Source', raw: true },
] as const;

function Views({ source, setSource }: Pick<Props, 'source' | 'setSource'>) {
  return (
    <div className="seg-icons">
      {VIEWS.map(({ icon, label, raw }) => (
        <button
          className={cx(source === raw && 'on')}
          aria-label={label}
          title={label}
          aria-pressed={source === raw}
          key={label}
          onClick={() => setSource(raw)}
          type="button"
        >
          <Icon name={icon} size="sm" />
        </button>
      ))}
    </div>
  );
}
