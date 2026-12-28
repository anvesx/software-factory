/** The theme swatches; the choice is remembered in this browser. */
'use client';
import { cx } from '@/components/ui/cx';
import { useLook } from './useLook';

const THEMES = [
  ['google', 'Google'],
  ['google-dark', 'Google dark'],
  ['classic', 'Classic'],
  ['classic-dark', 'Classic dark'],
  ['sand', 'Sand'],
  ['ocean', 'Ocean'],
  ['forest', 'Forest'],
  ['lavender', 'Lavender'],
  ['graphite', 'Graphite'],
  ['midnight', 'Midnight'],
  ['oled', 'Black'],
  ['contrast', 'High contrast'],
] as const;

export function Choices() {
  const [theme, pick] = useLook('theme');
  return (
    <div className="themes">
      {THEMES.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={cx('theme', theme === id && 'on')}
          aria-pressed={theme === id}
          onClick={() => pick(id)}
        >
          <span className="swatch" data-theme={id}>
            <i />
            <i />
          </span>
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
