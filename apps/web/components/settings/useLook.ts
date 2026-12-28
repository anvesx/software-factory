/** One look setting: starts at the default, then reads this browser's choice. */
'use client';
import { useEffect, useState } from 'react';
import type { LookKey } from '@/lib/look';
import { applyLook, DEFAULT_LOOK, readLook } from '@/lib/look';

export function useLook(key: LookKey) {
  const [value, setValue] = useState(DEFAULT_LOOK[key]);
  useEffect(() => {
    setValue(readLook(key));
  }, [key]);
  const pick = (next: string) => {
    applyLook(key, next);
    setValue(next);
  };
  return [value, pick] as const;
}
