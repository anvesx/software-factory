/** What the run has produced: its plan, pull request and changed files. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { IconName } from '@/components/ui/Icon';
import { Icon } from '@/components/ui/Icon';

type Row = { icon: IconName; text: string; href?: string };

export function Outputs({ run }: { run: RunDetail }) {
  const rows = outputRows(run);
  return (
    <section>
      <h4>Outputs</h4>
      {rows.length === 0 && <p className="empty">Nothing yet.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.text}>
            <OutputRow row={row} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function OutputRow({ row }: { row: Row }) {
  const body = (
    <>
      <Icon name={row.icon} size="sm" />
      <span className="grow">{row.text}</span>
    </>
  );
  if (!row.href) return <span className="prow">{body}</span>;
  return (
    <a className="prow" href={row.href} rel="noopener noreferrer" target="_blank">
      {body}
    </a>
  );
}

function outputRows({ plan, ticketId, pullRequest, diff }: RunDetail): Row[] {
  const rows: Row[] = [];
  if (plan) rows.push({ icon: 'doc', text: `${ticketId}-plan.md` });
  if (pullRequest)
    rows.push({ icon: 'code', text: `Pull request #${pullRequest.number}`, href: pullRequest.url });
  const files = new Set([...diff.matchAll(/^diff --git a\/.+ b\/(.+)$/gm)].map((hit) => hit[1]));
  for (const text of files) if (text) rows.push({ icon: 'file', text });
  return rows;
}
