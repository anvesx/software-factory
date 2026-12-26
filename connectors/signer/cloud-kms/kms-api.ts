/** One request to Cloud KMS. Every failure becomes a `CloudKmsFailed` without the token. */
export class CloudKmsFailed extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudKmsFailed';
  }
}

/** The parser's own error quotes the text, cut where it likes, so it is replaced. */
function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('the answer was not JSON');
  }
}

export type KmsOptions = {
  token: () => Promise<string>;
  fetch: typeof globalThis.fetch;
  timeoutMs: number;
};

export function kmsApi({ token, fetch, timeoutMs }: KmsOptions) {
  /** `resource` is the key version name, with `/publicKey` or `:asymmetricSign` after it. */
  return async (resource: string, body?: unknown): Promise<Record<string, unknown>> => {
    let secret = '';
    let status = 0;
    try {
      secret = await token();
      const response = await fetch(`https://cloudkms.googleapis.com/v1/${resource}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
        body: body === undefined ? null : JSON.stringify(body),
        // A redirect is not an answer from the key, and must not carry the token elsewhere.
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = response.status;
      const text = await response.text();
      if (!response.ok) throw new Error(text);
      // Anything that is not an object has none of the fields the caller looks for.
      return Object(parse(text));
    } catch (error) {
      // Without a token there is nothing to hide it by, so that error is not repeated.
      // Hide before cutting, or a cut could leave half of the token. The error is not chained.
      const reason = secret
        ? String(error).replaceAll(secret, '***').slice(0, 300)
        : 'no access token';
      throw new CloudKmsFailed(`Cloud KMS answered ${status} on ${resource}: ${reason}`);
    }
  };
}
