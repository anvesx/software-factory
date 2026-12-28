/** The parent branch field and the three row buttons. */
'use client';
import { useId } from 'react';
import type { useRepoActions } from './useRepoActions';

export function BranchControls({ actions }: { actions: ReturnType<typeof useRepoActions> }) {
  const { branch, setBranch, save, test, setConfirm } = actions;
  const id = useId();
  return (
    <>
      <div className="field">
        <label htmlFor={id}>Parent branch</label>
        <input
          id={id}
          className="input"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
        />
      </div>
      <div className="chips">
        <button type="button" className="btn outline sm" onClick={() => void save()}>
          Save
        </button>
        <button type="button" className="btn outline sm" onClick={() => void test()}>
          Test
        </button>
        <button type="button" className="btn danger sm" onClick={() => setConfirm(true)}>
          Remove
        </button>
      </div>
    </>
  );
}
