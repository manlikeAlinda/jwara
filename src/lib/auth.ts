// src/lib/auth.ts
import type { NextAuthOptions, User as NextAuthUser } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/db";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,

  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
    updateAge: 60 * 30,
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email" },
        password: { label: "Password", type: "password" },
      },
      // ✅ Correct signature + return type
      async authorize(
        creds: Record<"email" | "password", string> | undefined,
        _req
      ): Promise<NextAuthUser | null> {
        const email = String(creds?.email ?? "").toLowerCase().trim();
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            isActive: true,
            passwordHash: true,
          },
        });
        if (!user || !user.isActive || !user.passwordHash) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          await prisma.user
            .update({
              where: { id: user.id },
              data: { failedLoginCount: { increment: 1 } },
            })
            .catch(() => {});
          return null;
        }

        await prisma.user
          .update({
            where: { id: user.id },
            data: { failedLoginCount: 0, lastLoginAt: new Date() },
          })
          .catch(() => {});

        // ✅ Minimal NextAuthUser is fine here
        return { id: user.id, email: user.email, name: user.name ?? undefined };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      // If we have an email (first login or subsequent calls), enrich the token
      const email = user?.email ?? token.email;
      if (!email) return token;

      const u = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, name: true },
      });
      if (!u) return token;

      // Gather roles + permissions
      const userRoles = await prisma.userRole.findMany({
        where: { userId: u.id },
        select: { roleId: true, role: { select: { name: true } } },
      });
      const roleNames = userRoles
        .map((r) => r.role?.name)
        .filter((x): x is string => Boolean(x));
      const roleIds = userRoles.map((r) => r.roleId);

      const directPerms = await prisma.userPermission.findMany({
        where: { userId: u.id },
        select: { permission: { select: { key: true } } },
      });
      const rolePerms = roleIds.length
        ? await prisma.rolePermission.findMany({
            where: { roleId: { in: roleIds } },
            select: { permission: { select: { key: true } } },
          })
        : [];

      const permKeys = new Set<string>();
      rolePerms.forEach((p) => p.permission?.key && permKeys.add(p.permission.key));
      directPerms.forEach((p) => p.permission?.key && permKeys.add(p.permission.key));

      token.user = {
        id: u.id,
        email: u.email,
        name: u.name ?? undefined,
        roles: roleNames,
        permissions: Array.from(permKeys),
      };

      return token;
    },

    async session({ session, token }) {
      if (token.user) {
        session.user = token.user;
      }
      return session;
    },
  },
};
