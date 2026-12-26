// Validates email and change body for invite and change routes.
import { ROLES, type Role } from '#contracts/api/console.ts';
import { BadRequest } from '#contracts/api/http.ts';

export function validateInviteBody(body: unknown): { email: string; role: Role } {
  if (!body || typeof body !== 'object') throw new BadRequest();
  const { email, role } = body as { email?: unknown; role?: unknown };
  const emailStr = validateEmail(email);
  const roleStr = validateRole(role);
  return { email: emailStr, role: roleStr };
}

function validateEmail(value: unknown): string {
  if (typeof value !== 'string') throw new BadRequest();
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) throw new BadRequest();
  if (/\s/.test(trimmed)) throw new BadRequest();
  const parts = trimmed.split('@');
  if (parts.length !== 2) throw new BadRequest();
  const [local, domain] = parts;
  if (!local || !domain) throw new BadRequest();
  return trimmed.toLowerCase();
}

function validateRole(value: unknown): Role {
  const role = ROLES.find((known) => known === value);
  if (!role) throw new BadRequest();
  return role;
}

export function validateChangeBody(body: unknown): { role?: Role; active?: boolean } {
  if (!body || typeof body !== 'object') throw new BadRequest();
  const keys = Object.keys(body);
  for (const k of keys) {
    if (k !== 'role' && k !== 'active') throw new BadRequest();
  }
  const result: { role?: Role; active?: boolean } = {};
  if ('role' in body) result.role = validateRole(body.role);
  if ('active' in body) {
    if (typeof body.active !== 'boolean') throw new BadRequest();
    result.active = body.active;
  }
  if (keys.length === 0) throw new BadRequest();
  return result;
}
