/** Keyboard-first composer under the queued plan comments. A failed draft stays for retry. */
'use client';
import type { KeyboardEvent } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Pending } from './Pending';
import type { ComposerProps } from './useComposer';
import { useComposer } from './useComposer';

export function Composer(props: ComposerProps) {
  const { composer, drafts } = props;
  const draft = useComposer(props);
  const blocked = composer.can ? undefined : (composer.reason ?? 'You cannot send here.');
  return (
    <>
      <Pending list={drafts.drafts} remove={drafts.remove} blocked={blocked} />
      {draft.error && (
        <p className="error-note" role="alert">
          {draft.error}
        </p>
      )}
      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          void draft.send();
        }}
      >
        <Field draft={draft} blocked={blocked} hint={hintOf(props)} />
        <button
          aria-label="Send"
          className="send"
          disabled={Boolean(blocked) || draft.empty}
          title={blocked}
          type="submit"
        >
          <Icon name="up" size="sm" />
        </button>
      </form>
    </>
  );
}

function hintOf({ composer, drafts }: ComposerProps) {
  return drafts.drafts.length ? 'Add a note, or just send' : composer.hint;
}

type FieldProps = { draft: ReturnType<typeof useComposer>; blocked?: string; hint: string };

function Field({ draft, blocked, hint }: FieldProps) {
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void draft.send();
    }
  };
  return (
    <textarea
      aria-label="Message"
      autoComplete="off"
      disabled={Boolean(blocked)}
      maxLength={4000}
      onChange={(event) => draft.edit(event.target.value)}
      onKeyDown={key}
      placeholder={blocked ?? hint}
      rows={1}
      style={{ fieldSizing: 'content', height: 'auto' }}
      value={draft.text}
    />
  );
}
