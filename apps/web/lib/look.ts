/** Theme, density and font: remembered in this browser and put on the <html> element. */

export type LookKey = 'theme' | 'density' | 'font';

export const DEFAULT_LOOK: Record<LookKey, string> = {
  theme: 'google',
  density: 'cozy',
  font: 'google',
};

/** Runs inline before first paint; storage may be blocked, then the defaults stay. */
export const lookScript = `try{for(const k of ['theme','density','font']){const v=localStorage.getItem('os_'+k);if(v)document.documentElement.dataset[k]=v}}catch{/* storage blocked: the defaults stay */}`;

export function readLook(key: LookKey): string {
  try {
    return localStorage.getItem(`os_${key}`) ?? DEFAULT_LOOK[key];
  } catch {
    return DEFAULT_LOOK[key];
  }
}

export function applyLook(key: LookKey, value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(`os_${key}`, value);
  } catch {
    return; /* Storage may be blocked; the choice lasts for this tab. */
  }
}
