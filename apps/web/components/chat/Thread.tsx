/** Thread screen: title bar, timeline, approvals and composer, with one pane on the right. */
'use client';
import type { ThreadSummary } from '#contracts/api/workspace/threads.ts';
import { DetailsPane } from '@/components/details/DetailsPane';
import { useReloadThreads } from '@/components/folders/menu/useChangeThread';
import { OpenPlan } from '@/components/plan/PlanFile';
import { PlanPane } from '@/components/plan/PlanPane';
import { useDrafts } from '@/components/plan/usePlan';
import { useSession } from '@/lib/session';
import { ChatBar } from './bar/ChatBar';
import { Composer } from './compose/Composer';
import { useSendPlan } from './compose/useSendPlan';
import { RunNotices } from './run/RunNotices';
import { useRun } from './run/useRun';
import { useRunAction } from './run/useRunAction';
import { useRunRefresh } from './run/useRunRefresh';
import { Stream } from './Stream';
import { useMessages } from './useMessages';
import { usePane } from './usePane';

type Props = { thread: ThreadSummary; threadId: string };

export function Thread(props: Props) {
  return <Screen key={props.threadId} {...props} />;
}

function Screen({ thread, threadId }: Props) {
  const { runId } = thread;
  const { pane, toggle, open, close } = usePane();
  const messages = useMessages(threadId);
  const { view } = useSession();
  const drafts = useDrafts(view?.me?.email, runId);
  const run = useRun(runId);
  const refresh = useRunRefresh(runId);
  const action = useRunAction(runId, () =>
    Promise.all([refresh(), run.mutate(), messages.mutate()]),
  );
  const send = useSendPlan(runId, drafts, () => messages.mutate());
  const composer = messages.data?.composer;
  const reload = useReloadThreads();
  const sent = () => void Promise.all([messages.mutate(), reload()]);
  const allowed = view?.allowed ?? [];
  return (
    <div className="chat-layout">
      <div className="chat">
        <ChatBar {...{ thread, run: run.data, allowed, action, pane, toggle }} />
        <OpenPlan value={() => open('plan')}>
          <Stream messages={messages} me={view?.me?.email} runId={runId} />
        </OpenPlan>
        <div className="d-bottom">
          <div className="d-center">
            <RunNotices {...{ run, allowed, action }} />
            {composer && (
              <Composer
                composer={composer}
                drafts={drafts}
                send={send}
                sent={sent}
                threadId={threadId}
              />
            )}
          </div>
        </div>
      </div>
      {pane === 'details' && <DetailsPane runId={runId} close={close} />}
      {pane === 'plan' && <PlanPane add={drafts.add} close={close} runId={runId} />}
    </div>
  );
}
