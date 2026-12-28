/** The text selected inside the plan, where it sits, and where to put the Comment button. */
'use client';
import type { RefObject } from 'react';
import { useEffect, useState } from 'react';
import type { Anchor } from './usePlan';

export type Pick = { quote: string; section: string; at: Anchor; top: number; left: number };

export function useSelection(body: RefObject<HTMLElement | null>, title: string) {
  const [pick, setPick] = useState<Pick | null>(null);
  useEffect(() => {
    const read = () => setPick(readSelection(body.current, title));
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, [body, title]);
  return [pick, setPick] as const;
}

function readSelection(box: HTMLElement | null, title: string): Pick | null {
  const found = box ? blockRange(box) : null;
  if (!box || !found) return null;
  const { block, range } = found;
  const quote = range.toString();
  if (!quote.trim()) return null;
  const before = document.createRange();
  before.selectNodeContents(block);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  return {
    quote: quote.trim().slice(0, 1000),
    section: (headingAbove(box, block) ?? title).slice(0, 200),
    at: { n: Number(block.dataset.n), start, end: start + quote.length },
    ...place(box, range),
  };
}

/** A selection that runs into the next block is cut at the end of the first one. */
function blockRange(box: HTMLElement) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0).cloneRange();
  const from = range.startContainer;
  const element = from instanceof Element ? from : from.parentElement;
  const block = element?.closest<HTMLElement>('[data-n]');
  if (!block || !box.contains(block)) return null;
  if (!block.contains(range.endContainer)) range.setEnd(block, block.childNodes.length);
  return { block, range };
}

function headingAbove(box: HTMLElement, block: HTMLElement) {
  return [...box.querySelectorAll('h1,h2,h3')]
    .filter((head) => Number((head as HTMLElement).dataset.n) <= Number(block.dataset.n))
    .pop()?.textContent;
}

function place(box: HTMLElement, range: Range) {
  const rect = range.getBoundingClientRect();
  const frame = box.getBoundingClientRect();
  return {
    top: rect.bottom - frame.top + box.scrollTop + 6,
    left: Math.max(8, Math.min(rect.left - frame.left, box.clientWidth - 132)),
  };
}
