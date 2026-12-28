/** The conversation, with the run's trace after the first two messages. */
'use client';
import type { ChatMessage, ThreadMessages } from '#contracts/api/workspace/chat.ts';
import { TraceInline } from '@/components/trace/TraceInline';
import { Message } from './Message';
import type { useMessages } from './useMessages';
import { useStickToBottom } from './useStickToBottom';

type Messages = ReturnType<typeof useMessages>;
type Props = { messages: Messages; me?: string; runId: string | null };

export function Stream({ messages, me, runId }: Props) {
  const scroller = useStickToBottom();
  return (
    <div className="d-scroll scroll" ref={scroller} role="log">
      <div className="d-center stream">
        <Timeline messages={messages} me={me} runId={runId} />
      </div>
    </div>
  );
}

function Timeline({ messages: { data, error, loadOlder, mutate }, me, runId }: Props) {
  if (!data && !error) return <p className="empty">Loading messages…</p>;
  if (!data) return <Offline retry={() => void mutate()} />;
  const all = [...data.messages, ...data.asking.map(question)];
  const show = (message: ChatMessage) => (
    <Message key={message.id} message={message} me={me} read={data.readIds.includes(message.id)} />
  );
  return (
    <>
      {error && <Offline retry={() => void mutate()} />}
      {data.older && <Older load={loadOlder} />}
      {!all.length && !runId && (
        <p className="empty">Say what you need done. It becomes this thread.</p>
      )}
      {all.slice(0, 2).map(show)}
      {runId && <TraceInline key={runId} runId={runId} />}
      {all.slice(2).map(show)}
    </>
  );
}

function Offline({ retry }: { retry: () => void }) {
  return (
    <p className="error-note" role="alert">
      Messages are offline. Retry when the connection returns.{' '}
      <button className="btn ghost sm" onClick={retry} type="button">
        Retry
      </button>
    </p>
  );
}

function Older({ load }: { load: () => Promise<void> }) {
  return (
    <button className="btn ghost sm" onClick={() => void load()} type="button">
      Load earlier
    </button>
  );
}

/** A question the run is asking reads as a message from the factory. */
function question(text: ThreadMessages['asking'][number]): ChatMessage {
  const blank = { about: null, at: '', author: null, sentAs: null, seq: 0 };
  return { ...blank, from: 'agent', id: text, text };
}
