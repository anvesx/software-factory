/** Runs one of the design's plain scripts after the page is up. Fails when the file does not load. */
export function addScript(src: string): Promise<void> {
  return new Promise((loaded, failed) => {
    const script = document.createElement('script');
    Object.assign(script, { src, onload: () => loaded(), onerror: () => failed(new Error(src)) });
    document.body.append(script);
  });
}
