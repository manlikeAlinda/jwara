// src/types/next-auth.d.ts
import { DefaultSession } from "next-auth";
import "next-auth";
import "next-auth/jwt";

export type AppUser = {
  id: string;
  email: string;
  name?: string | null;
  roles: string[];
  permissions: string[];
};

declare module "next-auth" {
  interface Session {
    // Keep default fields AND include your enriched user
    user: (DefaultSession["user"] & AppUser) | AppUser;
  }

  // Keep User MINIMAL so `authorize` can return it
  interface User {
    id: string;
    email: string;
    name?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    // We enrich the token with roles/permissions in the jwt callback
    user?: AppUser;
  }
}
