/** A segmented choice: one of a few, all visible. */
import { cx } from './cx';

type Props<V extends string> = {
  value: string;
  options: readonly (readonly [V, string])[];
  onChange: (value: V) => void;
  label: string;
};

export function Seg<V extends string>({ value, options, onChange, label }: Props<V>) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === value}
          className={cx(id === value && 'on')}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
