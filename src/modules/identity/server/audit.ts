// src/modules/identity/server/audit.ts

import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function audit(
  actorId: string | null,
  action: string,
  target: string | null,
  meta?: Record<string, unknown>,
) {
  // Align with the meta field type in AuditLogCreateInput:
  // NullableJsonNullValueInput | InputJsonValue | undefined
  const metaValue = meta as
    | Prisma.InputJsonValue
    | Prisma.NullableJsonNullValueInput
    | undefined;

  await prisma.auditLog.create({
    data: {
      actorId: actorId ?? null,
      action,
      target,
      meta: metaValue,
    },
  });
}

