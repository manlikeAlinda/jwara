// src/modules/identity/server/rbac.ts

import { prisma } from "@/lib/db";
import type { AppUser } from "../domain/principal";

export async function buildPrincipal(userId: string): Promise<AppUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return null;

  // Get roles for this user
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
    select: {
      roleId: true,
      role: { select: { name: true } },
    },
  });

  const roles = new Set<string>();
  const roleIds: string[] = [];

  for (const ur of userRoles) {
    if (ur.role?.name) roles.add(ur.role.name);
    roleIds.push(ur.roleId);
  }

  // Get permissions from roles
  const rolePermissions = roleIds.length
    ? await prisma.rolePermission.findMany({
        where: { roleId: { in: roleIds } },
        select: {
          permission: { select: { key: true } },
        },
      })
    : [];

  // Get direct user permissions
  const userPermissions = await prisma.userPermission.findMany({
    where: { userId },
    select: {
      permission: { select: { key: true } },
    },
  });

  const permissions = new Set<string>();

  for (const rp of rolePermissions) {
    if (rp.permission?.key) permissions.add(rp.permission.key);
  }

  for (const up of userPermissions) {
    if (up.permission?.key) permissions.add(up.permission.key);
  }

  const principal: AppUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: [...roles],
    permissions: [...permissions],
  };

  return principal;
}
