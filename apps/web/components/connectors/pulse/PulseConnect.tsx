/** Connect Pulse: address, token, project, person, save. */
'use client';
import { Notice } from '../Notice';
import { ChoiceField } from './ChoiceField';
import { PulseAccess } from './PulseAccess';
import { usePulseForm } from './usePulseForm';

type Props = { urls: string[]; saved: () => void; cancel?: () => void };

export function PulseConnect({ urls, saved, cancel }: Props) {
  const { form, ...on } = usePulseForm(urls, saved);
  if (!urls.length)
    return (
      <Notice severity="warning">No Pulse address is allowed here. An admin must add one.</Notice>
    );
  return (
    <form
      className="detail"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        void on.save();
      }}
    >
      <PulseAccess form={form} on={on} urls={urls} />
      <ChoiceField
        label="Project"
        items={form.projects}
        value={form.projectId}
        onPick={on.pickProject}
      />
      <ChoiceField
        label="Person"
        items={form.people}
        value={form.personId}
        onPick={on.pickPerson}
      />
      {form.error && <Notice severity="error">{form.error}</Notice>}
      <div className="chips">
        <button type="submit" className="btn primary sm" disabled={form.busy || !form.personId}>
          Save
        </button>
        {cancel && (
          <button type="button" className="btn ghost sm" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
