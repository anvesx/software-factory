/** Tells every signed-in person that the factory is stopped, with who, when and why. */
'use client';
import { useFactory } from '@/components/admin/factory/useFactory';

/** The side gap keeps the small screen's menu button clear. */
const PLACE = { margin: '8px 12px 0', paddingInline: 56 };

export function FactoryBanner() {
  const { data } = useFactory();
  if (!data?.stopped) return null;
  const when = data.at ? new Date(data.at).toLocaleString() : null;
  const said = [data.by && `by ${data.by}`, when, data.note].filter(Boolean).join(' · ');
  return (
    <div className="gate" role="status" style={PLACE}>
      <div className="grow">
        <b>Factory stopped</b>
        <p>No agent is working.{said && ` Stopped ${said}`}</p>
      </div>
    </div>
  );
}
