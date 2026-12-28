/** The audit rows in the design's table. Entries have no id, so a repeat gets a number in its key. */
import type { AuditEntry } from '#contracts/api/admin.ts';

export function AuditTable({ entries }: { entries: AuditEntry[] }) {
  return (
    <div className="table-x">
      <table className="audit">
        <thead>
          <tr>
            {['Time', 'Who', 'Did', 'On', 'Why'].map((name) => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keyed(entries).map(([key, entry]) => (
            <tr key={key}>
              <td>{new Date(entry.at).toLocaleString()}</td>
              <td>{entry.who}</td>
              <td>{entry.did}</td>
              <td>{entry.on}</td>
              <td>{entry.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function keyed(entries: AuditEntry[]): [string, AuditEntry][] {
  const seen = new Map<string, number>();
  return entries.map((entry) => {
    const base = [entry.at, entry.kind, entry.on, entry.did].join('|');
    const times = (seen.get(base) ?? 0) + 1;
    seen.set(base, times);
    return [`${base}#${times}`, entry];
  });
}
