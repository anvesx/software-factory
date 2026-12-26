// A stand-in for the server in the shell's tests: it answers by method and path and keeps the calls.

export type Call = { method: string; url: string; body: unknown };

export function fakeServer(answers: Record<string, [status: number, body: unknown]>) {
  const calls: Call[] = [];
  const fetch = async (url: string, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? 'GET';
    calls.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const [status, body] = answers[`${method} ${url}`] ?? [404, { error: `No route ${url}.` }];
    return new Response(JSON.stringify(body), { status });
  };
  return { fetch, calls, answers };
}

export const me = { email: 'owner@factory.local', name: 'Ola Owner', role: 'owner' };

export function signedIn(): Record<string, [number, unknown]> {
  return {
    'GET /api/session': [200, { me, allowed: ['view', 'approve-plan'], signInAs: [] }],
    'GET /api/tickets': [200, []],
    'GET /api/runs': [200, [{ id: 'run 1', version: 1 }]],
    'GET /api/runs/run%201': [200, { id: 'run 1', version: 1 }],
  };
}
