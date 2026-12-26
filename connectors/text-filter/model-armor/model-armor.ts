/** A text filter that asks Google's Model Armor. Text it could not check is an error. */
import type { TextFilter } from '#contracts/ports/text-filter.ts';
import { findings, ModelArmorFailed } from './answer.ts';

export { ModelArmorFailed };

// The place becomes part of the host, so nothing in it may end the host name early.
const TEMPLATE = /^projects\/[^/?#]+\/locations\/([a-z0-9-]+)\/templates\/[^/?#]+$/;

export type ModelArmorOptions = {
  template: string;
  token: () => Promise<string>;
  fetch: typeof globalThis.fetch;
  timeoutMs: number;
};

export function modelArmor({ template, token, fetch, timeoutMs }: ModelArmorOptions): TextFilter {
  const place = TEMPLATE.exec(template)?.[1];
  if (!place) throw new ModelArmorFailed('the template name is not valid');
  const url = `https://modelarmor.${place}.rep.googleapis.com/v1/${template}:sanitizeUserPrompt`;

  // token() is first in the list: if it throws at once, no promise is left to reject unheard.
  const tokenBefore = (signal: AbortSignal) =>
    Promise.race([
      token(),
      new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      }),
    ]);

  async function ask(text: string): Promise<unknown> {
    // One deadline for the token and the request together.
    const signal = AbortSignal.timeout(timeoutMs);
    let status = 0;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${await tokenBefore(signal)}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ userPromptData: { text } }),
        redirect: 'manual',
        signal,
      });
      status = response.status;
      if (response.ok) return await response.json();
    } catch {
      // The original error is dropped: it can quote the token or the ticket text.
    }
    // The body is never reported, because the service can echo the text in it.
    throw new ModelArmorFailed(status ? `no usable answer (status ${status})` : 'no answer');
  }

  return { check: async (text) => (text === '' ? [] : findings(await ask(text))) };
}
