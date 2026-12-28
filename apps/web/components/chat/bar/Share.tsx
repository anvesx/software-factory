/** Copies the thread's name, with its run and repository when it has them. */
'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

export function Share({ text }: { text: string }) {
  const [copied, setCopied] = useState('');
  const share = async () => {
    setCopied(await copy(text));
    setTimeout(() => setCopied(''), 1600);
  };
  return (
    <>
      {copied && (
        <span className="copied" role="status">
          {copied}
        </span>
      )}
      <button
        aria-label="Share"
        className="icon-btn"
        onClick={() => void share()}
        title="Copy thread name"
        type="button"
      >
        <Icon name="share" />
      </button>
    </>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return 'Copied';
  } catch {
    return 'Copy is blocked here';
  }
}
