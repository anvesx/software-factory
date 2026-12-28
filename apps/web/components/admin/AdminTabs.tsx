/** The Admin page: the tabs the session allows, the chosen one kept in ?tab=. */
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Seg } from '@/components/ui/Seg';
import { useSession } from '@/lib/session';
import { TabBody } from './TabBody';
import { permittedTabs } from './tabs';

export function AdminTabs() {
  const { view } = useSession();
  const params = useSearchParams();
  const router = useRouter();
  const tabs = permittedTabs(view?.allowed ?? []);
  const first = tabs[0];
  if (!view) return null;
  if (!first) return <p className="empty">Your role does not allow this.</p>;
  const current = tabs.find((tab) => tab.id === params.get('tab')) ?? first;
  return (
    <>
      <Seg
        label="Admin sections"
        onChange={(id) => router.replace(`/admin?tab=${id}`)}
        options={tabs.map((tab) => [tab.id, tab.label] as const)}
        value={current.id}
      />
      <TabBody id={current.id} />
    </>
  );
}
