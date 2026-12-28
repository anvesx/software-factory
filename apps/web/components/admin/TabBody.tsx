/** Mounts only the chosen tab, so a hidden tab makes no API call. */
'use client';
import { AccessTab } from './access/AccessTab';
import { AuditTab } from './audit/AuditTab';
import { FactoryTab } from './factory/FactoryTab';
import { PeopleTab } from './people/PeopleTab';
import { RunsTab } from './runs/RunsTab';
import type { TabId } from './tabs';
import { UsageTab } from './usage/UsageTab';

export function TabBody({ id }: { id: TabId }) {
  if (id === 'access') return <AccessTab />;
  if (id === 'people') return <PeopleTab />;
  if (id === 'audit') return <AuditTab />;
  if (id === 'usage') return <UsageTab />;
  if (id === 'factory') return <FactoryTab />;
  return <RunsTab />;
}
