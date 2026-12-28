/** Address and token, then the button that loads the projects they reach. */
'use client';
import { useId } from 'react';
import type { usePulseForm } from './usePulseForm';

type On = Omit<ReturnType<typeof usePulseForm>, 'form'>;
type Props = { form: ReturnType<typeof usePulseForm>['form']; on: On; urls: string[] };

export function PulseAccess({ form, on, urls }: Props) {
  const id = useId();
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-url`}>Pulse address</label>
        <select
          id={`${id}-url`}
          className="select"
          value={form.url}
          onChange={(e) => on.setUrl(e.target.value)}
        >
          {urls.map((url) => (
            <option key={url} value={url}>
              {url}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${id}-token`}>Token</label>
        <input
          id={`${id}-token`}
          className="input"
          type="password"
          autoComplete="off"
          value={form.token}
          onChange={(e) => on.setToken(e.target.value)}
        />
      </div>
      <div className="chips">
        <button
          type="button"
          className="btn outline sm"
          disabled={form.busy || !form.token}
          onClick={() => void on.loadProjects()}
        >
          Load projects
        </button>
      </div>
    </>
  );
}
