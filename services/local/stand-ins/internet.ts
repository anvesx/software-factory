/** Every outside service the factory calls, as one stand-in `fetch`. Nothing leaves this computer. */
import { gemini } from './gemini.ts';
import { gitHubSite } from './github.ts';
import { googleSignIn } from './google.ts';
import { pulseBoard } from './pulse.ts';

export function internet(remotePath: string, anasEmail: string) {
  const pulse = pulseBoard(anasEmail);
  const models = gemini();
  const gitHub = gitHubSite(remotePath);
  /** Requests no stand-in knew. The test expects none. */
  const unanswered: string[] = [];

  const siteFor = (host: string) => {
    if (host === 'pulse.test') return pulse.answer;
    if (host.endsWith('github.com')) return gitHub.answer;
    if (host.endsWith('aiplatform.googleapis.com')) return models.answer;
    if (host.endsWith('googleapis.com')) return googleSignIn;
    return undefined;
  };

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    const reply = await siteFor(url.hostname)?.(request, url);
    if (reply) return reply;
    unanswered.push(`${request.method} ${url.href}`);
    return Response.json({ message: 'Not Found' }, { status: 404 });
  };

  return { fetch, pulse, gitHub, models, unanswered };
}
