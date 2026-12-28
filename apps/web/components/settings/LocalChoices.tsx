/** Density and font, applied to this page and remembered in this browser. */
'use client';
import { Seg } from '@/components/ui/Seg';
import { useLook } from './useLook';

const DENSITIES = [
  ['compact', 'Compact'],
  ['cozy', 'Cozy'],
  ['spacious', 'Spacious'],
] as const;

const FONTS = [
  ['google', 'Roboto'],
  ['inter', 'Inter'],
  ['system', 'System'],
  ['serif', 'Serif'],
  ['mono', 'Mono'],
] as const;

export function LocalChoices() {
  const [density, setDensity] = useLook('density');
  const [font, setFont] = useLook('font');
  return (
    <>
      <div className="set-row">
        <div>
          <b>Density</b>
        </div>
        <Seg label="Density" value={density} options={DENSITIES} onChange={setDensity} />
      </div>
      <div className="set-row">
        <div>
          <b>Font</b>
        </div>
        <Seg label="Font" value={font} options={FONTS} onChange={setFont} />
      </div>
    </>
  );
}
