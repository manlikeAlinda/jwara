import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { Session } from "next-auth";
import type { AppUser } from "@/types/next-auth";

function rolesOf(session: Session | null): string[] {
  const u = session?.user as AppUser | undefined;
  return Array.isArray(u?.roles) ? u!.roles.map((r: string) => r.toLowerCase()) : [];
}

export default async function PostLogin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const roles = rolesOf(session);
  if (roles.includes("administrator")) redirect("/admin/dashboard");
  if (roles.includes("user")) redirect("/");

  redirect("/");
}
