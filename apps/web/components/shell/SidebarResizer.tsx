/** The sidebar's right edge: drag it, or use the arrow keys, to set the width; it is remembered. */
'use client';
import type { KeyboardEvent, PointerEvent } from 'react';
import { useEffect, useRef } from 'react';

const KEY = 'sidebar-width';
const MIN = 220;
const MAX = 480;
const STEP = 16;

export function SidebarResizer() {
  const edge = useRef<HTMLHRElement>(null);
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved) apply(edge.current, saved);
  }, []);
  return (
    <hr
      ref={edge}
      className="resizer"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Sidebar width"
      onPointerDown={startDrag}
      onPointerMove={drag}
      onKeyDown={nudge}
      onDoubleClick={(event) => reset(event.currentTarget)}
    />
  );
}

function startDrag(event: PointerEvent<HTMLHRElement>) {
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
}

function drag(event: PointerEvent<HTMLHRElement>) {
  const edge = event.currentTarget;
  if (!edge.hasPointerCapture(event.pointerId)) return;
  const left = edge.parentElement?.getBoundingClientRect().left ?? 0;
  apply(edge, event.clientX - left);
}

function nudge(event: KeyboardEvent<HTMLHRElement>) {
  const by = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key];
  if (!by) return;
  event.preventDefault();
  const side = event.currentTarget.parentElement?.querySelector('.side');
  apply(event.currentTarget, (side?.getBoundingClientRect().width ?? MIN) + by);
}

function apply(edge: HTMLHRElement | null, width: number) {
  const clamped = Math.round(Math.min(MAX, Math.max(MIN, width)));
  edge?.parentElement?.style.setProperty('--sidebar-w', `${clamped}px`);
  edge?.setAttribute('aria-valuenow', String(clamped));
  localStorage.setItem(KEY, String(clamped));
}

function reset(edge: HTMLHRElement) {
  edge.parentElement?.style.removeProperty('--sidebar-w');
  edge.removeAttribute('aria-valuenow');
  localStorage.removeItem(KEY);
}
