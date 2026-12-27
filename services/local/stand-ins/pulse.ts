/** Stands in for Pulse: one project, one person, and cards that the test can assign. */
import { ANA, card, TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';

export const PROJECT = { id: 'project-1', name: 'Greetings' };

export function pulseBoard(email: string) {
  const facts = {
    'Ticket id': '`V1-900`',
    'Kind of work': 'small-feature',
    'May change only': '`greet.mjs`, `test`',
  };
  const item = card('V1-900', facts);
  const comments: string[] = [];
  let looks = 0;

  async function answer(request: Request, url: URL): Promise<Response | undefined> {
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
    answer,
    item,
    comments,
    /** How many times the factory has read the board. */
    looks: () => looks,
    /** What a person does on the board: picks Ana in the card's "assigned to" box. */
    assignToAna: () => Object.assign(item, { assigneeId: ANA }),
  };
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
