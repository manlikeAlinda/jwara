type CanArgs = {
  user?: {
    roles?: string[];
    permissions?: string[];
  } | null;
  anyOf?: string[]; // permission keys; OR logic
  allOf?: string[]; // AND logic
};

export function can({ user, anyOf, allOf }: CanArgs): boolean {
  if (!user) return false;

  const perms = new Set(user.permissions ?? []);
  const hasAny = !anyOf || anyOf.length === 0 || anyOf.some(p => perms.has(p));
  const hasAll = !allOf || allOf.every(p => perms.has(p));
  return hasAny && hasAll;
}

export function isAdmin(user?: { roles?: string[] } | null): boolean {
  return !!user?.roles?.includes("Administrator");
}
