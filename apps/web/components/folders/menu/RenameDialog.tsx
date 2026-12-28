/** Renames a thread. Portalled out of the sidebar, which moves on small screens. */
'use client';
import type { FormEvent } from 'react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { useDismiss } from '@/components/ui/useDismiss';
import { TitleField } from './TitleField';
import { useChangeThread } from './useChangeThread';

type Props = { thread: ThreadSummary; close: () => void };

export function RenameDialog({ thread, close }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const { title, setTitle, submit, refused, busy } = useRename(thread, close);
  useDismiss(form, true, close);
  return createPortal(
    <div className="overlay">
      <form ref={form} className="modal sm" role="dialog" aria-label="Rename" onSubmit={submit}>
        <div className="sheet-head">
          <h3>Rename thread</h3>
        </div>
        <TitleField title={title} setTitle={setTitle} refused={refused} />
        <Actions close={close} busy={busy} />
      </form>
    </div>,
    document.body,
  );
}

function useRename({ id, title: old }: ThreadSummary, close: () => void) {
  const { change } = useChangeThread();
  const [title, setTitle] = useState(old);
  const [refused, setRefused] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await change(id, { title });
      close();
    } catch (error) {
      setRefused(error instanceof Error ? error.message : 'The thread was not renamed.');
      setBusy(false);
    }
  };
  return { title, setTitle, submit, refused, busy };
}

function Actions({ close, busy }: { close: () => void; busy: boolean }) {
  return (
    <div className="item">
      <span className="txt" />
      <button type="button" className="btn ghost" onClick={close}>
        Cancel
      </button>
      <button type="submit" className="btn primary" disabled={busy}>
        Save
      </button>
    </div>
  );
}
