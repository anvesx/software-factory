// Checks what was sent to invite a person or to change one.
import type { Role } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';
import { BadRequest } from '#contracts/api/http.ts';

export function validateInviteBody(body: unknown): { email: string; role: Role } {
  if (!body || typeof body !== 'object')
    throw new BadRequest('Send a JSON object with email and role.');
  const { email, role } = body as { email?: unknown; role?: unknown };
  const emailStr = validateEmail(email);
  const roleStr = validateRole(role);
  return { email: emailStr, role: roleStr };
}

function validateEmail(value: unknown): string {
  if (typeof value !== 'string')
    throw new BadRequest('Enter an email address like name@company.com.');
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254)
    throw new BadRequest('Enter an email address like name@company.com.');
  if (/\s/.test(trimmed)) throw new BadRequest('Enter an email address like name@company.com.');
  const parts = trimmed.split('@');
  if (parts.length !== 2) throw new BadRequest('Enter an email address like name@company.com.');
  const [local, domain] = parts;
  if (!local || !domain) throw new BadRequest('Enter an email address like name@company.com.');
  return trimmed.toLowerCase();
}

function validateRole(value: unknown): Role {
  const role = ROLES.find((known) => known === value);
  if (!role)
    throw new BadRequest('Select a role from the list: viewer, requester, approver, owner, admin.');
  return role;
}

export function validateChangeBody(body: unknown): { role?: Role; active?: boolean } {
  if (!body || typeof body !== 'object')
    throw new BadRequest('Send a JSON object with role and/or active.');
  const keys = Object.keys(body);
  refuseOtherKeys(keys);
  const result: { role?: Role; active?: boolean } = {};
  if ('role' in body) result.role = validateRole(body.role);
  if ('active' in body) result.active = validateActive(body.active);
  if (keys.length === 0) throw new BadRequest('Send at least role or active.');
  return result;
}

function refuseOtherKeys(keys: string[]): void {
  if (keys.some((key) => key !== 'role' && key !== 'active')) {
    throw new BadRequest('Only role and active are allowed.');
  }
}

function validateActive(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new BadRequest('Send active as true or false.');
  return value;
}
