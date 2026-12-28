/** The tick, cross or dot in front of a stage. */
import { Icon } from '@/components/ui/Icon';

export function Mark({ state }: { state: string }) {
  if (state === 'done') return <Glyph name="check" />;
  if (state === 'failed' || state === 'stopped') return <Glyph name="x" />;
  return (
    <span className="mark">
      <i />
    </span>
  );
}

function Glyph({ name }: { name: 'check' | 'x' }) {
  return (
    <span className="mark">
      <Icon name={name} size="sm" />
    </span>
  );
}
