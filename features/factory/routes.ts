/** API routes for seeing and operating the factory-wide emergency switch. */
import type { FactoryBody, FactoryView } from '#contracts/api/factory.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest } from '#contracts/api/http.ts';
import type { FactorySwitch } from '#contracts/ports/guards/factory-switch.ts';

export function factoryRoutes(factory: FactorySwitch): ApiRoute[] {
  return [readRoute(factory), writeRoute(factory)];
}

function readRoute(factory: FactorySwitch): ApiRoute {
  return { method: 'GET', path: '/api/factory', needs: 'view', handle: () => factory.read() };
}

function writeRoute(factory: FactorySwitch): ApiRoute {
  return {
    method: 'POST',
    path: '/api/factory',
    needs: 'stop-factory',
    handle: ({ body, me }) => set(factory, body, me.email),
  };
}

async function set(factory: FactorySwitch, body: unknown, by: string): Promise<FactoryView> {
  const { stopped, note } = bodyOf(body);
  return factory.set(stopped, by, note);
}

function bodyOf(body: unknown): FactoryBody & { note: string } {
  const value = body as FactoryBody | null;
  if (!value || typeof value.stopped !== 'boolean')
    throw new BadRequest('stopped must be true or false');
  if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > 500)) {
    throw new BadRequest('The note must be text of at most 500 characters');
  }
  return { stopped: value.stopped, note: value.note ?? '' };
}
