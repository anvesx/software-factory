/** Which right pane is open. Escape closes it, unless the person is typing or in a menu. */
'use client';
import { useEffect, useState } from 'react';

export type Pane = 'details' | 'plan' | null;

const KEEPS_ESCAPE = 'input, textarea, .thread-menu';

export function usePane() {
  const [pane, setPane] = useState<Pane>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const own = event.target instanceof Element && event.target.closest(KEEPS_ESCAPE);
      if (event.key === 'Escape' && !event.defaultPrevented && !own) setPane(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const toggle = (next: Pane) => setPane((now) => (now === next ? null : next));
  return { pane, toggle, open: setPane, close: () => setPane(null) };
}
