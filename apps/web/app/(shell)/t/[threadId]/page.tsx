/** Thread route deliberately delegates interactive content to its owned slot. */
import { ThreadSlot } from '@/components/shell/ThreadSlot';

export default async function ThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  return <ThreadSlot threadId={threadId} />;
}
