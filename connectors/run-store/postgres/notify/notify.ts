/** Writes new notices and settles obsolete waits within the run-move transaction. */
import type { PoolClient } from 'pg';
import type { Run } from '#contracts/handoff/run.ts';
import { notificationFor } from '#packages/notification-rules/notification-for.ts';

type NoticeOptions = { client: PoolClient; before: Run; after: Run; actor: string };

export async function notifyRunMove({
  client,
  before,
  after,
  actor,
}: NoticeOptions): Promise<void> {
  const notice = notificationFor(before, after);
  const settled = settledKind(before, after);
  if (!notice && !settled) return;
  await client.query(
    SQL,
    values({ before, after, actor, audience: notice?.audience ?? null, settled }),
  );
}

function settledKind(before: Run, after: Run): string | null {
  if (before.waitingFor === 'plan-approval' && after.waitingFor !== before.waitingFor)
    return 'plan-approval';
  if (before.waitingFor === 'merge-approval' && after.waitingFor !== before.waitingFor)
    return 'merge-approval';
  if (before.state === 'needs-input' && after.state !== before.state) return 'question';
  return null;
}

function values(
  options: Omit<NoticeOptions, 'client'> & { audience: string | null; settled: string | null },
) {
  const { before, after, actor, audience, settled } = options;
  return [
    after.updatedAt,
    after.id,
    settled,
    after.version,
    notificationFor(before, after)?.kind ?? null,
    actor,
    audience,
    after.ownerId,
  ];
}

const SQL = `with settled as (
  update notifications set read_at = $1 where run_id = $2 and kind = $3 and read_at is null
), added as (
  insert into notifications (user_id, run_id, version, kind, at)
  select id, $2, $4, $5, $1 from users
  where active and lower(email) <> lower($6) and (
    ($7 = 'owner' and id = $8) or ($7 = 'approvers' and (id = $8 or role in ('approver', 'owner', 'admin')))
    or ($7 = 'merge-approvers' and role in ('owner', 'admin') and ($8 is null or id <> $8))
  ) on conflict do nothing
) select 1`;
