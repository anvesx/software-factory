/** Stands in for Pulse: one project, one person, and cards that the test can assign. */
import { ANA, card, TOKEN } from '#connectors/ticket-source/pulse/fake-card.ts';

export const PROJECT = { id: 'project-1', name: 'Greetings' };

const FACTS = {
  'Ticket id': '`V1-900`',
  'Kind of work': 'small-feature',
  'May change only': '`greet.mjs`, `test`',
};
/** Where a comment's file is put. Whoever has the address may write there, so it takes no token. */
const STORED = '/stored/comment-file';

export function pulseBoard(email: string) {
  const item = card('V1-900', FACTS);
  const comments: string[] = [];
  const files: string[] = [];
  let looks = 0;

  function boardAnswer(request: Request, url: URL) {
    if (!request.headers.get('authorization')?.includes(TOKEN)) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { pathname } = url;
    if (pathname === '/api/tasks') {
      looks += 1;
      return Response.json({ items: [item] });
    }
    const project = projectAnswer(pathname, email);
    if (project) return project;
    if (!pathname.startsWith(`/api/tasks/${item.id}`)) return undefined;
    return cardAnswer(request, item, comments);
  }

  return {
    answer: async (request: Request, url: URL): Promise<Response | undefined> =>
      (await storageAnswer(request, url, files)) ?? boardAnswer(request, url),
    item,
    comments,
    /** What the files on its comments hold. */
    files,
    /** How many times the factory has read the board. */
    looks: () => looks,
    /** What a person does on the board: picks Ana in the card's "assigned to" box. */
    assignToAna: () => Object.assign(item, { assigneeId: ANA }),
  };
}

/** A comment's file: first the card gives an address, then the file is put there. */
async function storageAnswer(request: Request, url: URL, files: string[]) {
  if (url.pathname.endsWith('/comments/attachments/upload')) {
    return Response.json({ url: `${url.origin}${STORED}`, key: 'comment-file' });
  }
  if (request.method !== 'PUT' || url.pathname !== STORED) return undefined;
  files.push(await request.text());
  return new Response();
}

function projectAnswer(pathname: string, email: string): Response | undefined {
  if (pathname === '/api/projects') return Response.json({ projects: [PROJECT] });
  if (pathname !== `/api/projects/${PROJECT.id}/members`) return undefined;
  return Response.json({ members: [{ id: ANA, name: 'Ana', email }] });
}

async function cardAnswer(request: Request, item: object, comments: string[]): Promise<Response> {
  if (request.method === 'PATCH') Object.assign(item, await request.json());
  if (request.method === 'POST') comments.push(JSON.stringify(await request.json()));
  return Response.json({ item });
}
