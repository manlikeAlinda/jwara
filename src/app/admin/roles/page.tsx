// src/app/admin/roles/page.tsx
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { Session } from "next-auth";
import type { AppUser } from "@/types/next-auth";

export const dynamic = "force-dynamic";

function getRoles(session: Session | null): string[] {
  const u = session?.user as Partial<AppUser> | undefined;
  return Array.isArray(u?.roles) ? u.roles : [];
}

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  // Accept either "Admin" or "Administrator" (avoid naming mismatch)
  const roles = getRoles(session);
  const isAdmin = roles.includes("Admin") || roles.includes("Administrator");
  if (!isAdmin) redirect("/signin");
  return session;
}

// ---- SERVER ACTION ----
const elevateAction = async (formData: FormData): Promise<void> => {
  "use server";
  await requireAdmin();

  const schema = z.object({
    userId: z.string().min(1),
    roleId: z.string().min(1),
    mode: z.enum(["replace", "add"]).default("replace"),
  });
  const parsed = schema.safeParse({
    userId: formData.get("userId"),
    roleId: formData.get("roleId"),
    mode: (formData.get("mode") as string) ?? "replace",
  });
  if (!parsed.success) return;

  const { userId, roleId, mode } = parsed.data;

  const [user, role] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
    prisma.role.findUnique({ where: { id: roleId }, select: { id: true } }),
  ]);
  if (!user || !role) return;

  await prisma.$transaction(async (tx) => {
    if (mode === "replace") await tx.userRole.deleteMany({ where: { userId } });
    await tx.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
  });

  revalidatePath("/admin/roles");
};

export default async function RolesPage() {
  await requireAdmin();

  const [users, roles, userRoleRows] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ email: "asc" }],
      select: { id: true, email: true, name: true },
    }),
    prisma.role.findMany({
      orderBy: [{ name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.userRole.findMany({
      include: { role: { select: { id: true, name: true } } },
    }),
  ]);

  const rolesMap = new Map<string, string[]>();
  for (const ur of userRoleRows) {
    if (!ur.userId) continue;
    const list = rolesMap.get(ur.userId) ?? [];
    if (ur.role?.name) list.push(ur.role.name);
    rolesMap.set(ur.userId, list);
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold mb-4">User Roles</h1>
      <p className="text-sm text-gray-500 mb-6">
        Pick a user and a role. Choose to <b>replace</b> all roles or <b>add</b> the role.
      </p>

      <form action={elevateAction} className="space-y-4 border rounded-lg p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex flex-col">
            <span className="mb-1 text-sm font-medium">User</span>
            <select name="userId" required className="border rounded px-3 py-2" defaultValue="">
              <option value="" disabled>— Select a user —</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.email}{u.name ? ` (${u.name})` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col">
            <span className="mb-1 text-sm font-medium">Role</span>
            <select name="roleId" required className="border rounded px-3 py-2" defaultValue="">
              <option value="" disabled>— Select a role —</option>
              {roles.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="flex items-center gap-6">
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="mode" value="replace" defaultChecked />
            <span>Replace user’s roles</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="mode" value="add" />
            <span>Add selected role</span>
          </label>
        </fieldset>

        <button type="submit" className="inline-flex items-center rounded bg-black px-4 py-2 text-white hover:opacity-90">
          Update Role
        </button>
      </form>

      <section className="mt-8">
        <h2 className="text-lg font-medium mb-2">Current Assignments</h2>
        <ul className="divide-y rounded border">
          {users.map(u => {
            const names = rolesMap.get(u.id) ?? [];
            return (
              <li key={u.id} className="p-3 flex justify-between">
                <span className="truncate">
                  <span className="font-medium">{u.email}</span>
                  {u.name ? <span className="text-gray-500"> — {u.name}</span> : null}
                </span>
                <span className="text-sm text-gray-600">{names.join(", ") || "—"}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
