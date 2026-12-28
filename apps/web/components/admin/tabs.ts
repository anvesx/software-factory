/** Which admin tabs exist and which allowed actions show each one. */
import type { Action } from '#contracts/api/actions.ts';

export type TabId = 'runs' | 'access' | 'people' | 'audit' | 'usage' | 'factory';
export type Tab = { id: TabId; label: string; needs: Action[] };

const TABS: Tab[] = [
  { id: 'runs', label: 'Runs', needs: ['pause', 'stop'] },
  { id: 'access', label: 'Access', needs: ['manage-users'] },
  { id: 'people', label: 'People', needs: ['manage-users'] },
  { id: 'audit', label: 'Audit', needs: ['manage-users'] },
  { id: 'usage', label: 'Usage', needs: ['see-usage'] },
  { id: 'factory', label: 'Factory', needs: ['stop-factory'] },
];

export function permittedTabs(allowed: Action[]): Tab[] {
  return TABS.filter((tab) => tab.needs.some((action) => allowed.includes(action)));
}
