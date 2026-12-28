/** What a thread change left to say: a refusal, or an archive that can be undone. */
'use client';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useChangeThread, useNotice } from './useChangeThread';

export function ThreadNotice() {
  const { notice, say } = useNotice();
  const { attempt } = useChangeThread();
  // biome-ignore lint/correctness/useExhaustiveDependencies: one timer per notice
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => say(null), 10_000);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice) return null;
  const { undo, text } = notice;
  return createPortal(
    <div className="toasts" role="status">
      <div className="toast">
        <p>{text}</p>
        {undo && (
          <button
            className="btn ghost sm"
            onClick={() => void attempt(undo.id, { archived: false }, null)}
            type="button"
          >
            Undo
          </button>
        )}
        <button className="btn ghost sm" onClick={() => say(null)} type="button">
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}
