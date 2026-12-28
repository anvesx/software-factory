/** The plan's headings behind the list button, with the one being read marked. */
'use client';
import type { RefObject } from 'react';
import { useCallback, useRef, useState } from 'react';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/Icon';
import { useDismiss } from '@/components/ui/useDismiss';

type Open = { heads: HTMLElement[]; current: number };

export function Outline({ body }: { body: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState<Open | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(null), []);
  useDismiss(box, open !== null, close);
  const toggle = () => setOpen(open ? null : reading(body.current));
  const go = (head: HTMLElement) => {
    head.scrollIntoView({ block: 'start', behavior: 'smooth' });
    close();
  };
  return (
    <div className="outline" ref={box}>
      <button
        className="icon-btn sm"
        aria-label="Outline"
        title="Outline"
        aria-expanded={open !== null}
        onClick={toggle}
        type="button"
      >
        <Icon name="list" size="sm" />
      </button>
      {open && <Headings open={open} go={go} />}
    </div>
  );
}

function Headings({ open, go }: { open: Open; go: (head: HTMLElement) => void }) {
  return (
    <nav aria-label="Headings">
      {open.heads.map((head, index) => (
        <button
          className={cx(index === open.current && 'on')}
          key={head.dataset.n}
          onClick={() => go(head)}
          type="button"
        >
          <i />
          <span>{head.textContent}</span>
        </button>
      ))}
    </nav>
  );
}

function reading(body: HTMLElement | null): Open | null {
  if (!body) return null;
  const heads = [...body.querySelectorAll<HTMLElement>('.md :is(h1, h2, h3)')];
  const line = body.getBoundingClientRect().top + 80;
  const passed = heads.filter((head) => head.getBoundingClientRect().top <= line).length;
  return { heads, current: Math.max(0, passed - 1) };
}
