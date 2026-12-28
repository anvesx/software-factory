/** The headers every web page carries: what it may load, where its forms go, who may frame it. */

export function pageHeaders(policy: string, https: boolean): Record<string, string> {
  return {
    'content-security-policy': policy,
    ...(https && { 'strict-transport-security': 'max-age=31536000' }),
  };
}

/**
 * Scripts need the nonce, a mark made new for each answer. Styles may be inline: Material UI and
 * style attributes write them, and a style cannot run code.
 */
export function contentPolicy(nonce: string, dev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self' https://github.com",
    "frame-ancestors 'none'",
  ].join('; ');
}
