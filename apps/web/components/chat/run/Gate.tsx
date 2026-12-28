/** The approval a waiting run asks for. An approval names exactly what was shown. */
'use client';
import type { Action } from '#contracts/api/actions.ts';
import type { RunDetail } from '#contracts/api/console.ts';
import { Icon } from '@/components/ui/Icon';
import type { RunAction } from './useRunAction';

type Props = { run: RunDetail; allowed: Action[]; action: RunAction };

export function Gate({ run, allowed, action }: Props) {
  const gate = gateOf(run);
  if (!gate) return null;
  const why = allowed.includes(gate.name) ? undefined : gate.refusal;
  return (
    <div className="gate">
      <div className="grow">
        <b>{gate.title}</b>
        <p>{why ?? gate.about}</p>
      </div>
      <button
        className="btn primary sm"
        disabled={Boolean(why) || !gate.value || action.busy}
        onClick={() => void action.act(gate.name, { value: gate.value })}
        title={why}
        type="button"
      >
        <Icon name={why ? 'lock' : 'check'} size="sm" />
        <span>{action.busy ? 'Sending…' : gate.label}</span>
      </button>
    </div>
  );
}

function gateOf(run: RunDetail) {
  if (run.status !== 'waiting') return null;
  if (run.waitingFor === 'plan-approval') return planGate(run);
  return run.waitingFor === 'merge-approval' ? mergeGate(run) : null;
}

function planGate(run: RunDetail) {
  return {
    name: 'approve-plan' as const,
    title: 'The plan needs your approval',
    label: 'Approve plan',
    refusal: 'Your role cannot approve a plan.',
    about: run.plan?.summary,
    value: run.planHash,
  };
}

function mergeGate({ pullRequest, patchId }: RunDetail) {
  return {
    name: 'approve-merge' as const,
    title: 'Merge needs a code owner',
    label: 'Approve merge',
    refusal: 'Your role cannot approve a merge.',
    about: pullRequest ? <PullLink {...pullRequest} /> : 'The change is ready.',
    value: patchId,
  };
}

function PullLink({ number, url }: { number: number; url: string }) {
  return (
    <a href={url} rel="noopener noreferrer" target="_blank">
      Pull request #{number} is ready.
    </a>
  );
}
