/** The design's titled panel section. Callers escape what they pass in. */
export const section = (title: string, body: string, right = ''): string =>
  `<div class="sec"><div class="lab"><span>${title}</span><span>${right}</span></div>${body}</div>`;
