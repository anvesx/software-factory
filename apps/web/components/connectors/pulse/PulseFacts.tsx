/** What is connected, its buttons, and the cards assigned through it. */
'use client';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import { ConfirmDialog } from '../ConfirmDialog';
import { Notice } from '../Notice';
import { AssignmentList } from './AssignmentList';
import type { usePulseActions } from './usePulseActions';

type Props = {
  actions: ReturnType<typeof usePulseActions>;
  change: () => void;
  view: ConnectionsView & { pulse: NonNullable<ConnectionsView['pulse']> };
};

export function PulseFacts({ actions, change, view }: Props) {
  const { note, confirm, setConfirm, test, drop } = actions;
  const { pulse } = view;
  return (
    <>
      <dl className="facts">
        <dt>Project</dt>
        <dd>{pulse.projectName}</dd>
        <dt>Person</dt>
        <dd>{pulse.personName}</dd>
        <dt>Address</dt>
        <dd>{pulse.url}</dd>
      </dl>
      {note && <Notice severity={note.severity}>{note.text}</Notice>}
      <div className="chips">
        <button type="button" className="btn outline sm" onClick={() => void test()}>
          Test
        </button>
        <button type="button" className="btn ghost sm" onClick={change}>
          Change
        </button>
        <button type="button" className="btn danger sm" onClick={() => setConfirm(true)}>
          Disconnect
        </button>
      </div>
      <h2>Assigned cards</h2>
      <AssignmentList list={view.assignments} />
      <ConfirmDialog
        onCancel={() => setConfirm(false)}
        onConfirm={() => void drop()}
        open={confirm}
        text="Cards assigned to you will no longer start runs."
        title="Disconnect Pulse?"
      />
    </>
  );
}
