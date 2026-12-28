/** Thread title bar: run menu beside the title, then share, details and plan. */
'use client';
import type { Action } from '#contracts/api/actions.ts';
import type { RunDetail } from '#contracts/api/console.ts';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import type { RunAction } from '../run/useRunAction';
import type { Pane } from '../usePane';
import { Share } from './Share';
import { ThreadMenu } from './ThreadMenu';

type Props = {
  thread: ThreadSummary;
  run?: RunDetail;
  allowed: Action[];
  action: RunAction;
  pane: Pane;
  toggle: (pane: Pane) => void;
};

export function ChatBar({ thread, run, allowed, action, pane, toggle }: Props) {
  const toggles = [
    { id: 'details', label: 'Details', icon: 'list', title: 'Stages and details' },
    { id: 'plan', label: 'Plan', icon: 'panel', title: 'Plan' },
  ] as const;
  return (
    <header className="chat-bar">
      <h1>{thread.title}</h1>
      {run && <ThreadMenu run={run} allowed={allowed} action={action} />}
      <span className="grow" />
      <div className="bar-actions">
        <Share text={run ? `${run.id} · ${thread.title} · ${run.repo}` : thread.title} />
        {toggles.map(({ id, label, icon, title }) => (
          <button
            aria-label={label}
            aria-pressed={pane === id}
            className={cx('icon-btn', pane === id && 'on')}
            key={id}
            onClick={() => toggle(id)}
            title={title}
            type="button"
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
    </header>
  );
}
