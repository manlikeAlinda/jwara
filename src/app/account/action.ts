// src/app/account/action.ts
"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

/**
 * Server action: update the *current* user's primary role.
 * Only allowed if the user is an Administrator or has `rbac.manage`.
 */
export async function updateOwnRole(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const sessionUserId = String(session.user.id);
  const userIdField = String(formData.get("userId") ?? "");
  const nextRoleId = String(formData.get("roleId") ?? "");

  if (!nextRoleId) {
    throw new Error("Role is required.");
  }

  // Safety: don’t allow changing someone else’s role
  if (userIdField !== sessionUserId) {
    throw new Error("Forbidden.");
  }

  // Load user + roles/permissions for authorization check
  const user = await prisma.user.findUnique({
    where: { id: sessionUserId },
    include: {
      roles: { include: { role: true } },
      permissions: { include: { permission: true } },
    },
  });

  if (!user) {
    throw new Error("User not found.");
  }

  const isAdmin = user.roles.some((ur) => ur.role.name === "Administrator");
  const canManageRole =
    isAdmin ||
    user.permissions.some((up) => up.permission.key === "rbac.manage");

  if (!canManageRole) {
    throw new Error("You are not allowed to change roles.");
  }

  // Treat role as singular – wipe old ones, set new one.
  await prisma.userRole.deleteMany({
    where: { userId: sessionUserId },
  });

  await prisma.userRole.create({
    data: {
      userId: sessionUserId,
      roleId: nextRoleId,
    },
  });

  // Revalidate pages that might depend on the role
  revalidatePath("/account");
  revalidatePath("/");
}
