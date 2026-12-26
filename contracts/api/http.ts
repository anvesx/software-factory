/** How a route is described. The web server checks `needs` before it calls the route, so no route can forget. */
import type { Action } from './actions.ts';
import type { Me } from './console.ts';

export type ApiRequest = {
  me: Me;
  params: Record<string, string>;
  /** What stands after the `?`. Text a person or another site wrote, so check it. */
  query: Record<string, string>;
  body: unknown;
};

export type ApiRoute = {
  method: 'GET' | 'POST';
  /** Such as `/api/runs/:id`. Each `:name` arrives in `params`. */
  path: string;
  needs: Action;
  /** The answer is sent as JSON, or as a redirect when it is a `Redirect`. */
  handle(request: ApiRequest): Promise<unknown>;
};

/** Sends the browser to another address, as 303. */
export class Redirect {
  readonly url: string;
  constructor(url: string) {
    this.url = url;
  }
}

/** Answered as 400. */
export class BadRequest extends Error {
  override readonly name = 'BadRequest';
  /** Every refusal says why, in one sentence a person can act on. */
  constructor(message: string) {
    super(message);
  }
}

/** Answered as 403. */
export class NotAllowed extends Error {
  override readonly name = 'NotAllowed';
  /** Every refusal says why, in one sentence a person can act on. */
  constructor(message: string) {
    super(message);
  }
}

/** Answered as 404. */
export class NotFound extends Error {
  override readonly name = 'NotFound';
  /** Every refusal says why, in one sentence a person can act on. */
  constructor(message: string) {
    super(message);
  }
}

/** Answered as 409: the connection is in use by a run that has not finished. */
export class ConnectionBusy extends Error {
  override readonly name = 'ConnectionBusy';
}
