/** Runs before each page: makes the nonce, tells Next to use it, and sends the page's headers. */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { connectorOf } from './components/connectors/catalog';
import { contentPolicy, pageHeaders } from './lib/page-security';

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = contentPolicy(nonce, process.env.NODE_ENV === 'development');
  const asked = new Headers(request.headers);
  asked.set('x-nonce', nonce);
  // Next reads the nonce for its own scripts from the policy on the request.
  asked.set('content-security-policy', policy);
  const response = answer(request, asked);
  for (const [name, value] of Object.entries(pageHeaders(policy, isHttps(request)))) {
    response.headers.set(name, value);
  }
  return response;
}

/**
 * An unknown connector is refused here. The shell draws its pages only in the browser, so
 * notFound() in the page would come after the 200 has been sent.
 */
function answer(request: NextRequest, headers: Headers) {
  const id = /^\/settings\/connectors\/([^/]+)\/?$/.exec(request.nextUrl.pathname)?.[1];
  const init = { request: { headers } };
  if (!id || connectorOf(id)) return NextResponse.next(init);
  return NextResponse.rewrite(new URL('/no-such-page', request.url), init);
}

/** Behind a host that ends https, only this header tells how the browser came. */
function isHttps(request: NextRequest): boolean {
  const came = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol;
  return came.split(',')[0]?.trim().replace(':', '') === 'https';
}

/** The backend sends its own headers for /api and /auth. */
export const config = {
  matcher: [{ source: '/((?!api/|auth/|_next/static/|_next/image).*)' }],
};
