/** Reveals a line of a running stage character by character, once. */
'use client';
import { useEffect, useState } from 'react';

export function Typed({ text }: { text: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(text.length);
      return;
    }
    const id = setInterval(() => {
      setShown((count) => {
        if (count >= text.length) clearInterval(id);
        return count + 3;
      });
    }, 24);
    return () => clearInterval(id);
  }, [text]);
  return <>{text.slice(0, shown)}</>;
}
