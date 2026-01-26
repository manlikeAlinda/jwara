// src/modules/identity/server/policy.ts

import type { AppUser } from "../domain/principal";

export function hasRole(user: AppUser | undefined, required: string[]): boolean {
  if (!user) return false;
  return required.some((r) => user.roles.includes(r));
}

export function hasPermission(
  user: AppUser | undefined,
  required: string[],
): boolean {
  if (!user) return false;
  return required.some((p) => user.permissions.includes(p));
}
