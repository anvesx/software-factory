/** How a route is described. The web server checks `needs` before it calls the route, so no route can forget. */
import type { Action } from './actions.ts';
import type { Me } from './console.ts';

export type ApiRequest = { me: Me; params: Record<string, string>; body: unknown };

export type ApiRoute = {
  method: 'GET' | 'POST';
  /** Such as `/api/runs/:id`. Each `:name` arrives in `params`. */
  path: string;
  needs: Action;
  handle(request: ApiRequest): Promise<unknown>;
};

/** Answered as 400. */
export class BadRequest extends Error {
  override readonly name = 'BadRequest';
}

/** Answered as 403. */
export class NotAllowed extends Error {
  override readonly name = 'NotAllowed';
}

/** Answered as 404. */
export class NotFound extends Error {
  override readonly name = 'NotFound';
}
