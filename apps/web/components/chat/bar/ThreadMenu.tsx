/** Pause, resume and stop, behind the dots next to the title. */
'use client';
import { useCallback, useRef, useState } from 'react';
import type { Action } from '#contracts/api/actions.ts';
import type { RunDetail } from '#contracts/api/console.ts';
import { Icon } from '@/components/ui/Icon';
import { useDismiss } from '@/components/ui/useDismiss';
import type { RunAction } from '../run/useRunAction';

type Props = { run: RunDetail; allowed: Action[]; action: RunAction };

export function ThreadMenu({ run, allowed, action }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(box, open, close);
  if (run.status === 'done' || run.status === 'stopped') return null;
  const pick = (name: string) => {
    close();
    void action.act(name);
  };
  return (
    <div className="thread-menu" ref={box}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Run actions"
        className="icon-btn sm"
        disabled={action.busy}
        onClick={() => setOpen(!open)}
        type="button"
      >
        <Icon name="more" size="sm" />
      </button>
      {open && <Items paused={run.status === 'paused'} allowed={allowed} pick={pick} />}
    </div>
  );
}

type ItemsProps = { paused: boolean; allowed: Action[]; pick: (name: string) => void };

function Items({ paused, allowed, pick }: ItemsProps) {
  const toggle = paused
    ? ({ name: 'resume', icon: 'play', label: 'Resume', needs: 'pause' } as const)
    : ({ name: 'pause', icon: 'pause', label: 'Pause', needs: 'pause' } as const);
  const stop = { name: 'stop', icon: 'stop', label: 'Stop run', needs: 'stop' } as const;
  return (
    <div className="menu-list" role="menu">
      {[toggle, stop].map(({ name, icon, label, needs }) => {
        const can = allowed.includes(needs);
        return (
          <button
            className={name === 'stop' ? 'danger' : undefined}
            disabled={!can}
            key={name}
            onClick={() => pick(name)}
            role="menuitem"
            title={can ? undefined : `Your role cannot ${needs} a run.`}
            type="button"
          >
            <Icon name={can ? icon : 'lock'} size="sm" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
