/** Writes a comment on a Pulse card. A file goes to Pulse's storage first, then the comment names it. */
import { z } from 'zod';
import type { NoteFile } from '#contracts/ports/work/ticket-source.ts';
import type { Api } from '../client/api.ts';
import { PulseFailed } from '../client/api.ts';

const WAIT_MS = 15_000;
const STORAGE = 'the file storage';
const MARKDOWN = 'text/markdown';
const uploadAnswer = z.object({ url: z.string(), key: z.string() });

type Fetch = typeof globalThis.fetch;

type SendCommentOptions = {
  api: Api;
  fetch?: Fetch | undefined;
  card: string;
  body: string;
  file?: NoteFile | undefined;
};

/** `card` is the card's path in the Pulse API. */
export async function sendComment(options: SendCommentOptions): Promise<void> {
  const { api, fetch = globalThis.fetch, card, body, file } = options;
  const attached = file ? { attachments: [await upload(api, fetch, card, file)] } : {};
  await api('POST', `${card}/comments`, { body, ...attached });
}

async function upload(api: Api, fetch: Fetch, card: string, file: NoteFile) {
  const about = {
    fileName: file.name,
    mimeType: MARKDOWN,
    fileSize: Buffer.byteLength(file.text),
  };
  const answer = await api('POST', `${card}/comments/attachments/upload`, about);
  const { url, key } = uploadAnswer.parse(answer);
  if (!url.startsWith('https://')) {
    throw new PulseFailed(0, STORAGE, 'Pulse gave an address that is not https');
  }
  await store(fetch, url, file.text);
  return { key, fileName: file.name };
}

/** The address is a secret: whoever has it may write the file. So no error repeats it. */
async function store(fetch: Fetch, url: string, text: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'PUT',
      headers: { 'content-type': MARKDOWN },
      body: text,
      redirect: 'manual',
      signal: AbortSignal.timeout(WAIT_MS),
    });
  } catch {
    throw new PulseFailed(0, STORAGE, 'no answer');
  }
  if (!response.ok) throw new PulseFailed(response.status, STORAGE, 'it refused the file');
}
