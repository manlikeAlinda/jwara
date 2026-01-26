// src/modules/identity/server/userService.ts

import { prisma } from "@/lib/db";

const MAX_FAILED = 5;

export async function recordFailedLogin(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginCount: { increment: 1 } },
  });
}

export async function canAttemptLogin(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { failedLoginCount: true },
  });

  if (!user) return false;
  return user.failedLoginCount < MAX_FAILED;
}

export async function resetFailedLogins(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginCount: 0 },
  });
}
