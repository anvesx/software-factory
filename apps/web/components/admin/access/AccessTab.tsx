/** Access tab: the table of what each role may do, in the design's matrix markup. */
'use client';
import type { Action } from '#contracts/api/actions.ts';
import type { AccessRole, AccessView } from '#contracts/api/admin.ts';
import { explain } from '../client';
import { useAccess } from './useAccess';

export function AccessTab() {
  const { data, error } = useAccess();
  if (error) return <p className="empty">{explain(error)}</p>;
  if (!data) return <p className="empty">Loading access…</p>;
  return (
    <>
      <h2>
        Roles <em>{data.roles.length}</em>
      </h2>
      <Matrix view={data} />
    </>
  );
}

function Matrix({ view }: { view: AccessView }) {
  return (
    <div className="table-x">
      <table className="matrix">
        <thead>
          <tr>
            <th>Who</th>
            {view.actions.map((action) => (
              <th key={action}>{words(action)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {view.roles.map((row) => (
            <RoleRow actions={view.actions} key={row.role} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoleRow({ row, actions }: { row: AccessRole; actions: Action[] }) {
  return (
    <tr>
      <th>
        {words(row.role)}
        <small> {row.members === 1 ? '1 person' : `${row.members} people`}</small>
      </th>
      {actions.map((action) => (
        <td key={action}>
          {row.may.includes(action) ? (
            <span className="pill a">Allowed</span>
          ) : (
            <span className="pill b">Blocked</span>
          )}
        </td>
      ))}
    </tr>
  );
}

function words(name: string): string {
  const spaced = name.replaceAll('-', ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
