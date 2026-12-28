/** Lets the details pane ask the inline trace to open one stage. */
'use client';
import { useEffect, useEffectEvent, useState } from 'react';
import type { ConsoleStage } from '#contracts/api/console.ts';

const EVENT = 'factory:show-stage';
type Detail = { runId: string; stage: ConsoleStage };

export function showStage(detail: Detail) {
  window.dispatchEvent(new CustomEvent<Detail>(EVENT, { detail }));
}

/** The stage asked for, until the card that shows it calls `shown`. */
export function useStageFocus(runId: string, onShow: () => void) {
  const [focus, setFocus] = useState<ConsoleStage | null>(null);
  const receive = useEffectEvent((event: Event) => {
    const { detail } = event as CustomEvent<Detail>;
    if (detail.runId !== runId) return;
    setFocus(detail.stage);
    onShow();
  });
  useEffect(() => {
    const listen = (event: Event) => receive(event);
    window.addEventListener(EVENT, listen);
    return () => window.removeEventListener(EVENT, listen);
  }, []);
  return { focus, shown: () => setFocus(null) };
}
