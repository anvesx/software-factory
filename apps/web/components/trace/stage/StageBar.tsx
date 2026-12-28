/** The running stage's filling bar. */
import type { Progress } from '../progress';

export function StageBar({ name, bar }: { name: string; bar: Progress }) {
  return (
    <div
      aria-label={`${name} progress`}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(bar.value)}
      className="stage-progress"
      role="progressbar"
    >
      <i style={{ width: `${bar.value}%` }} />
    </div>
  );
}
