// src/modules/identity/server/requireCatalogPermission.ts
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { AppUser } from "@/modules/identity/domain/principal";

export async function requireCatalogPermission(kind: "read" | "write") {
  const session = await getServerSession(authOptions);
  const user = session?.user as AppUser | undefined;

  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }

  // permissions is string[], not { key: string }[]
  const perms = new Set(user.permissions ?? []);

  if (kind === "read" && !perms.has("catalog.read") && !perms.has("catalog.write")) {
    throw new Error("FORBIDDEN");
  }

  if (kind === "write" && !perms.has("catalog.write")) {
    throw new Error("FORBIDDEN");
  }

  return user;
}