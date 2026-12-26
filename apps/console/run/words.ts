/** The words, colours and ages these views show. */
import type { ConsoleStage, RunStatus } from '#contracts/api/console.ts';
import type { IconName } from './icons.ts';

export const STAGES: Record<ConsoleStage, { name: string; icon: IconName }> = {
  intake: { name: 'Intake', icon: 'inbox' },
  spec: { name: 'Spec', icon: 'doc' },
  plan: { name: 'Plan', icon: 'list' },
  'gate-plan': { name: 'Approve plan', icon: 'person' },
  build: { name: 'Build', icon: 'code' },
  verify: { name: 'Verify', icon: 'check' },
  review: { name: 'Review', icon: 'eye' },
  'gate-merge': { name: 'Approve merge', icon: 'person' },
  merge: { name: 'Merge', icon: 'merge' },
  watch: { name: 'Watch', icon: 'pulse' },
};

export const STATUS: Record<RunStatus, { word: string; tone: 'ice' | 'amber' | 'ember' }> = {
  working: { word: 'Working', tone: 'ice' },
  waiting: { word: 'Waiting', tone: 'amber' },
  paused: { word: 'Paused', tone: 'amber' },
  done: { word: 'Done', tone: 'ice' },
  failed: { word: 'Failed', tone: 'ember' },
  stopped: { word: 'Stopped', tone: 'ember' },
};

/** A length of time as a number and its unit: 90 seconds is 1 min. */
export function span(seconds: number): [number, string] {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return [s, 's'];
  if (s < 3600) return [Math.floor(s / 60), 'min'];
  if (s < 86400) return [Math.floor(s / 3600), 'h'];
  return [Math.floor(s / 86400), 'd'];
}

export function ago(at: string, now: Date): string {
  const ms = now.getTime() - Date.parse(at);
  return Number.isNaN(ms) ? 'time unknown' : `${span(ms / 1000).join(' ')} ago`;
}
