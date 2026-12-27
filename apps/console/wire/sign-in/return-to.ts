/** Brings a person back to the plan they opened before they signed in. */
export const RETURN_TO = 'factory.return-to';

/** Only a plan page of this console counts, so a stored address can never lead anywhere else. */
export function planToReturnTo(store: Pick<Storage, 'getItem' | 'removeItem'>): string | null {
  const wanted = store.getItem(RETURN_TO);
  store.removeItem(RETURN_TO);
  return wanted && /^\/plan\.html\?run=[\w-]+$/.test(wanted) ? wanted : null;
}
