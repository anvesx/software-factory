/** A raw HTTP test client that preserves the path exactly as the test supplied it. */
import type { IncomingHttpHeaders } from 'node:http';
import { request } from 'node:http';

export type Reply = { status: number; headers: IncomingHttpHeaders; text: string };

export function testClient(port: number, origin: string) {
  const send = sendTo(port);
  return { send, post: postTo(send, origin), signIn: signInThrough(send) };
}

function sendTo(port: number) {
  return function send(
    method: string,
    url: string,
    headers: Record<string, string> = {},
    body = '',
  ) {
    return new Promise<Reply>((resolve, reject) => {
      const options = { host: '127.0.0.1', port, method, path: url, headers };
      const req = request(options, (res) => {
        let text = '';
        res.setEncoding('utf8').on('data', (chunk) => (text += chunk));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, text }));
      });
      req.on('error', reject).end(body);
    });
  };
}

function postTo(send: ReturnType<typeof sendTo>, origin: string) {
  return function post(
    url: string,
    cookie = '',
    body = '{}',
    headers: Record<string, string> = {},
  ) {
    return send(
      'POST',
      url,
      { cookie, origin, 'content-type': 'application/json', ...headers },
      body,
    );
  };
}

function signInThrough(send: ReturnType<typeof sendTo>) {
  return async function signIn(email = 'ann@x.test') {
    const first = await send('GET', `/auth/start?as=${email}`);
    const cookie = first.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
    const back = await send('GET', String(first.headers.location), { cookie });
    const session = back.headers['set-cookie']?.find((value) =>
      /^(__Host-)?factory_session=/.test(value),
    );
    return { back, cookie: session?.split(';')[0] ?? '' };
  };
}
