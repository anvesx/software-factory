/** One inline line icon by name. */
import { set1 } from './paths/set1';
import { set2 } from './paths/set2';
import { set3 } from './paths/set3';

const PATHS = { ...set1, ...set2, ...set3 };

export type IconName = keyof typeof PATHS;

export function Icon({ name, size }: { name: IconName; size?: 'sm' | 'lg' }) {
  return (
    <svg
      className={size ? `icon ${size}` : 'icon'}
      viewBox="0 0 24 24"
      aria-hidden="true"
      // The path strings are constants from ./paths, never user input.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: constant markup
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
