/** Takes the wording-rule marks out of the lines in the agent streams. */
import type { Route, StreamView } from '../page.ts';
import { unguard } from '../sign-in/guard.ts';

/** The streams box types agent lines straight onto the page, so their marks come out first. */
export function wrapStreams(route: Route): void {
  const { live } = route;
  if (!live) return;
  route.live = function (this: Route, ...args) {
    const seen: Route = this.vm ? { ...this, vm: plain(this.vm) } : this;
    return live.apply(seen, args);
  };
}

function plain(view: StreamView): StreamView {
  return {
    ...view,
    lanes: view.lanes.map((lane) => ({
      ...lane,
      lines: lane.lines.map((line) => ({ ...line, text: unguard(line.text) })),
    })),
  };
}
