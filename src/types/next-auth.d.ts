/* eslint-disable @typescript-eslint/no-empty-object-type */

// src/types/next-auth.d.ts
import "next-auth";
import "next-auth/jwt";
import type { AppUser } from "@/modules/identity/domain/principal";

declare module "next-auth" {
  interface Session {
    user: AppUser;
  }

  // We intentionally make NextAuth.User equal to AppUser
  interface User extends AppUser {}
}

export type AppUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
  roles?: string[] | undefined;
};

declare module "next-auth/jwt" {
  interface JWT {
    user?: AppUser;
  }
}
