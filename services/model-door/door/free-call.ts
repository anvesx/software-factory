/** Tells which calls Google does not charge for, so their money goes back to the day's limit. */
export function freeCall(response: Response): boolean {
  return response.status < 200 || response.status >= 300;
}

/** The call never reached Google, so nothing can be owed. Any other error leaves a doubt. */
export function isFreeError(error: unknown): boolean {
  if (error instanceof TypeError && error.message === 'fetch failed') {
    const code = (error.cause as { code?: string })?.code;
    return code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EAI_AGAIN';
  }
  return false;
}
