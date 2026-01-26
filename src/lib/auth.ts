// src/lib/auth.ts
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";

import { prisma } from "@/lib/db";
import { buildPrincipal } from "@/modules/identity/server/rbac";
import type { AppUser } from "@/modules/identity/domain/principal";

// ------------------- NextAuth config -------------------

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",          // "jwt" is valid here
    maxAge: 60 * 60 * 8,      // 8 hours
    updateAge: 60 * 30,       // 30 minutes
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const email = String(credentials.email).toLowerCase().trim();
        const password = String(credentials.password);

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: { increment: 1 } },
          });
          return null;
        }

        const principal = await buildPrincipal(user.id);
        if (!principal) return null;

        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: 0,
            lastLoginAt: new Date(),
          },
        });

        // This is what becomes `session.user` later
        return principal;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // On initial sign-in, stash user on the token
      if (user) {
        token.user = user as AppUser;
        return token;
      }

      // On subsequent requests, refresh from DB
      const existing = token.user as AppUser | undefined;
      if (existing?.id) {
        const principal = await buildPrincipal(existing.id);
        if (principal) {
          token.user = principal;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token.user) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session as any).user = token.user as AppUser;
      }
      return session;
    },
  },
};
