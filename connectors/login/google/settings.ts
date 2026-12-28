/** What Google sign-in needs to know about this factory. */
export type GoogleSettings = {
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
  /** Only accounts of this Google Workspace domain may sign in. Without it, any account may. */
  allowedDomain?: string | undefined;
  now: () => Date;
  fetch: typeof globalThis.fetch;
};
