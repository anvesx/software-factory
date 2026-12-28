/** A select over named choices, or a line saying there are none yet. */
'use client';
import { useId } from 'react';
import type { Choice } from '#contracts/api/connections.ts';

type Props = { label: string; items: Choice[]; value: string; onPick: (id: string) => void };

export function ChoiceField({ label, items, value, onPick }: Props) {
  const id = useId();
  if (!items.length) return <p className="hint">{label}: nothing to choose yet.</p>;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="select" value={value} onChange={(e) => onPick(e.target.value)}>
        <option value="" disabled>
          Choose…
        </option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}
