/** Retrieves a readable prompt on demand without browser persistence. */
'use client';
import { useState } from 'react';
import type { PromptView } from '#contracts/api/trace.ts';
import { api } from '@/lib/api';
import { LoadError } from '../LoadError';

export function PromptViewer({ callId, runId }: { callId: string; runId: string }) {
  const [view, setView] = useState<PromptView | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const show = async () => {
    setState('loading');
    try {
      setView(await api<PromptView>(`/api/runs/${runId}/trace/calls/${callId}`));
    } catch {
      setState('error');
    }
  };
  if (view) return <Prompt view={view} />;
  if (state === 'error')
    return <LoadError retry={() => void show()} text="The prompt could not load." />;
  return (
    <button
      className="btn ghost sm"
      disabled={state === 'loading'}
      onClick={() => void show()}
      type="button"
    >
      {state === 'loading' ? 'Loading prompt…' : 'Show prompt'}
    </button>
  );
}

function Prompt({ view }: { view: PromptView }) {
  return (
    <div className="tool-note">
      <pre>{view.prompt}</pre>
      {view.failure && <p className="error-note">{view.failure}</p>}
      {view.cut && <small>Shortened</small>}
    </div>
  );
}
