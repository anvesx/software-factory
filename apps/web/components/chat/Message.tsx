/** Safe rendering for one timeline message. */
'use client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatMessage } from '#contracts/api/workspace/chat.ts';
import { cx } from '@/components/ui/cx';

type Props = { message: ChatMessage; me?: string; read: boolean };

export function Message({ message, me, read }: Props) {
  const person = message.from === 'person';
  const note = caption(message, me, read);
  return (
    <div className={cx('msg', person && 'me')} dir="auto">
      {note && <small className="to">{note}</small>}
      <div className={cx('bubble', person ? 'me' : 'ai')}>
        {person ? message.text : <Markdown text={message.text} />}
      </div>
    </div>
  );
}

function caption({ author, sentAs }: ChatMessage, me: string | undefined, read: boolean) {
  const who = author && author !== me ? author : null;
  const steer = sentAs === 'steer' ? `To the builder · ${read ? 'Read' : 'Waiting'}` : null;
  return [who, steer].filter(Boolean).join(' · ');
}

/** The bubble keeps newlines, so Markdown's own blocks must not. */
function Markdown({ text }: { text: string }) {
  return (
    <div style={{ whiteSpace: 'normal' }}>
      <ReactMarkdown
        components={{
          a: ({ node: _, ...props }) => <a {...props} rel="noopener noreferrer" target="_blank" />,
        }}
        disallowedElements={['img']}
        remarkPlugins={[remarkGfm]}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
