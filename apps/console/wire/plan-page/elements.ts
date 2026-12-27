// Finds a part of the plan page by its id, and says which one is missing when the markup changed.
export class MissingElement extends Error {
  constructor(id: string) {
    super(`plan.html has no fitting element with the id "${id}"`);
    this.name = 'MissingElement';
  }
}

export function byId<T extends HTMLElement>(id: string, kind: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof kind)) throw new MissingElement(id);
  return found;
}
