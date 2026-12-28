/** A yes/no dialog for actions that cannot be taken back. Nothing is sent until Confirm. */
'use client';
import { useId, useRef } from 'react';
import { useDismiss } from '@/components/ui/useDismiss';

type Props = {
  title: string;
  text: string;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ title, text, open, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDismiss(ref, open, onCancel);
  if (!open) return null;
  return (
    <>
      <div className="overlay" aria-hidden="true" />
      <div className="modal sm" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <div className="box">
          <h3 id={titleId}>{title}</h3>
          <p>{text}</p>
          <div className="chips">
            <button type="button" className="btn ghost sm" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn danger sm" onClick={onConfirm}>
              Confirm
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
