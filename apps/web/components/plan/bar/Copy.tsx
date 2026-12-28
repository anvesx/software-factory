/** Copies the plan's Markdown and says whether the clipboard took it. */
'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

export function Copy({ text }: { text: string }) {
  const [done, setDone] = useState<boolean | null>(null);
  const copy = async () => {
    setDone(await navigator.clipboard.writeText(text).then(...SETTLED));
    setTimeout(() => setDone(null), 1600);
  };
  return (
    <>
      {done === false && <span className="hint">Copy blocked</span>}
      <button
        className="icon-btn sm"
        aria-label="Copy markdown"
        title={done ? 'Copied' : 'Copy markdown'}
        onClick={copy}
        type="button"
      >
        <Icon name={done ? 'check' : 'copy'} size="sm" />
      </button>
    </>
  );
}

const SETTLED = [() => true, () => false] as const;
