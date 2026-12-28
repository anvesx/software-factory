/** The main chat: an empty conversation whose first message becomes a thread. */
'use client';
import { useDrafts } from '@/components/plan/usePlan';
import { useCanStart, useSession } from '@/lib/session';
import { Composer } from '../compose/Composer';
import { useStartThread } from './useStartThread';

// Sending opens the new thread, so this screen has nothing to refresh.
const nothing = async () => undefined;

export function HomeChat() {
  const { view } = useSession();
  const drafts = useDrafts(view?.me?.email, null);
  const start = useStartThread();
  const canStart = useCanStart();
  const composer = {
    mode: 'saved' as const,
    can: canStart,
    reason: canStart ? null : 'Your role cannot start a thread.',
    hint: 'Message',
    planHash: null,
  };
  return (
    <div className="chat-layout">
      <div className="chat">
        <header className="chat-bar">
          <h1>New chat</h1>
        </header>
        <div className="d-scroll scroll">
          <div className="d-center stream">
            <p className="empty">Say what you need done. It becomes this thread.</p>
          </div>
        </div>
        <div className="d-bottom">
          <div className="d-center">
            <Composer
              composer={composer}
              drafts={drafts}
              send={nothing}
              start={start}
              sent={() => void nothing()}
              threadId=""
            />
          </div>
        </div>
      </div>
    </div>
  );
}
