/** Composer state. One send at a time; a retry of the same text keeps its client id. */
'use client';
import { useRef, useState } from 'react';
import type { ComposerState } from '#contracts/api/workspace/chat.ts';
import type { useDrafts } from '@/components/plan/usePlan';
import { api } from '@/lib/api';

export type ComposerProps = {
  composer: ComposerState;
  drafts: ReturnType<typeof useDrafts>;
  /** Sends the queued plan comments, with the typed note. */
  send: (note: string) => Promise<void>;
  threadId: string;
  sent: () => void;
  /** Given when there is no thread yet: sends the first message into a new one. */
  start?: (text: string, clientId: string) => Promise<void>;
};

export function useComposer(props: ComposerProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const sending = useRef(false);
  const clientId = useRef<string | null>(null);
  const empty = !text.trim() && !props.drafts.drafts.length;
  const send = async () => {
    if (sending.current || empty || !props.composer.can) return;
    sending.current = true;
    setError('');
    await attempt(async () => {
      await deliver(props, text, clientId);
      clientId.current = null;
      setText('');
      props.sent();
    }, setError);
    sending.current = false;
  };
  const edit = (value: string) => {
    clientId.current = null;
    setText(value);
  };
  return { edit, empty, error, send, text };
}

async function attempt(work: () => Promise<void>, fail: (message: string) => void) {
  try {
    await work();
  } catch (reason) {
    fail(reason instanceof Error ? reason.message : 'Message was not sent.');
  }
}

type ClientId = { current: string | null };

async function deliver(
  { composer, drafts, send, start, threadId }: ComposerProps,
  text: string,
  id: ClientId,
) {
  if (!start && drafts.drafts.length) return send(text);
  id.current ??= crypto.randomUUID();
  if (start) return start(text.trim(), id.current);
  await message(threadId, { clientId: id.current, text }, composer);
}

type Outgoing = { clientId: string; text: string };

function message(threadId: string, { clientId, text }: Outgoing, composer: ComposerState) {
  return api(`/api/threads/${threadId}/messages`, {
    body: JSON.stringify({
      clientId,
      mode: composer.mode,
      ...(composer.planHash ? { planHash: composer.planHash } : {}),
      text,
    }),
    method: 'POST',
  });
}
