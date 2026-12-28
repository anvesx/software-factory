/** Writes one comment on the quoted plan text. */
'use client';
import type { FormEvent, KeyboardEvent } from 'react';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

type Props = { quote: string; maySend: boolean; save: (text: string) => void; close: () => void };

export function CommentForm({ quote, maySend, save, close }: Props) {
  const [text, setText] = useState('');
  const submit = (event: FormEvent | KeyboardEvent) => {
    event.preventDefault();
    if (text.trim()) save(text.trim());
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing)
      submit(event);
  };
  return (
    <form className="comment-form" onSubmit={submit}>
      <header>
        <blockquote>{quote}</blockquote>
        <button
          type="button"
          className="icon-btn sm"
          aria-label="Close comment"
          title="Close"
          onClick={close}
        >
          <Icon name="x" size="sm" />
        </button>
      </header>
      <textarea
        ref={focusOnMount}
        rows={2}
        aria-label="Comment"
        placeholder="What should change here?"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={key}
      />
      {!maySend && <p className="hint">You may not send comments. Yours waits here unsent.</p>}
      <div>
        <button type="button" className="btn ghost sm" onClick={close}>
          Cancel
        </button>
        <button type="submit" className="btn primary sm" disabled={!text.trim()}>
          Add to chat
        </button>
      </div>
    </form>
  );
}

function focusOnMount(field: HTMLTextAreaElement | null) {
  field?.focus();
}
