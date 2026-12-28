/** Derives the one valid composer mode from a run. */

import type { Me } from '#contracts/api/console.ts';
import type { ChatMode, ThreadMessages } from '#contracts/api/workspace/chat.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { isFinal } from '#contracts/run-states/states.ts';

export type Allows = (role: Me['role'], action: 'answer' | 'steer') => boolean;

export function composer(
  run: Run | null,
  me: Me,
  planHash: string | null,
  allows: Allows,
): ThreadMessages['composer'] {
  const mode = modeOf(run);
  if (run && isFinal(run.state)) return closed(mode);
  return allowed(mode, me, planHash, allows);
}

function modeOf(run: Run | null): ChatMode {
  if (!run) return 'saved';
  if (run.state === 'needs-input') return 'answer';
  return run.waitingFor === 'plan-approval' ? 'question' : 'steer';
}

function closed(mode: ChatMode): ThreadMessages['composer'] {
  return { mode, can: false, reason: 'This run is over.', hint: '', planHash: null };
}

function allowed(
  mode: ChatMode,
  me: Me,
  planHash: string | null,
  allows: Allows,
): ThreadMessages['composer'] {
  const can = allows(me.role, mode === 'steer' ? 'steer' : 'answer');
  return {
    mode,
    can,
    reason: can ? null : 'Your role cannot send this message.',
    hint: hint(mode),
    planHash: mode === 'question' ? planHash : null,
  };
}

function hint(mode: ChatMode): string {
  if (mode === 'steer') return 'The builder reads this when it next works.';
  return mode === 'saved' ? 'Message' : 'Write a message.';
}
